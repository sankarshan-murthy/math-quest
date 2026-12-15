// Parent accounts (beta): a parent signs in with Google, and the family's
// progress (all kid profiles) is saved to their account, so it follows them to
// every device they sign in on. Signing in is optional: without it, progress
// stays on the device (and the family link still works).
//
// How sign-in works:
// - On the website, Firebase Auth opens the Google sign-in popup.
// - Inside the iPhone/iPad app, Google doesn't allow sign-in from an embedded
//   web view, so the app opens the website in Safari with a one-time code
//   (…/#signin=CODE). After the parent signs in there, the page leaves the
//   session for the app under that code (Firestore `handoff/CODE`), and the app
//   picks it up and deletes it.
// After sign-in, everything uses the Firebase REST APIs with the saved refresh token.
import { SYNC_CONFIG } from './sync-config';

export interface Account {
  uid: string;
  email: string;
  name: string;
  refreshToken: string;
  idToken?: string;
  /** ms timestamp when idToken expires */
  exp?: number;
}

const KEY = 'mathquest:account';
const listeners = new Set<(a: Account | null) => void>();

export const AUTH_DOMAIN = `${SYNC_CONFIG.projectId}.firebaseapp.com`;
const FS = `https://firestore.googleapis.com/v1/projects/${SYNC_CONFIG.projectId}/databases/(default)/documents`;

export function account(): Account | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Account) : null;
  } catch {
    return null;
  }
}

function save(a: Account | null) {
  if (a) localStorage.setItem(KEY, JSON.stringify(a));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l(a));
}

export function onAccount(l: (a: Account | null) => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function isNative(): boolean {
  return !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
}

/** A fresh ID token for the REST APIs (refreshed a few minutes before it expires). */
export async function idToken(): Promise<string | null> {
  const a = account();
  if (!a) return null;
  if (a.idToken && a.exp && a.exp - Date.now() > 5 * 60000) return a.idToken;
  const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${SYNC_CONFIG.apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(a.refreshToken)}`,
  });
  if (!r.ok) {
    // the session was revoked (or the account deleted): sign out on this device
    if (r.status === 400 || r.status === 401 || r.status === 403) save(null);
    throw new Error('token ' + r.status);
  }
  const j = await r.json();
  const next: Account = { ...a, idToken: j.id_token, refreshToken: j.refresh_token || a.refreshToken, exp: Date.now() + Number(j.expires_in || 3600) * 1000 };
  save(next);
  return next.idToken!;
}

/** Firestore document URL for this parent's family progress. */
export function accountDoc(a: Account) {
  return `${FS}/accounts/${a.uid}?key=${SYNC_CONFIG.apiKey}`;
}

type PopupUser = { uid: string; email: string | null; displayName: string | null; refreshToken: string; getIdToken: () => Promise<string> };

/** The Google popup (website only). Firebase is loaded only when it's needed. */
async function googlePopup(): Promise<PopupUser> {
  const [{ initializeApp, getApps }, auth] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const app = getApps()[0] ?? initializeApp({ apiKey: SYNC_CONFIG.apiKey, authDomain: AUTH_DOMAIN, projectId: SYNC_CONFIG.projectId });
  // nothing is kept by the SDK: the app keeps its own copy of the session
  const a = auth.initializeAuth(app, { persistence: auth.inMemoryPersistence, popupRedirectResolver: auth.browserPopupRedirectResolver });
  const provider = new auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await auth.signInWithPopup(a, provider);
  return cred.user as unknown as PopupUser;
}

async function fromUser(u: PopupUser): Promise<Account> {
  const tok = await u.getIdToken();
  return { uid: u.uid, email: u.email ?? '', name: u.displayName ?? (u.email ?? '').split('@')[0], refreshToken: u.refreshToken, idToken: tok, exp: Date.now() + 55 * 60000 };
}

export function friendlyError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? String((e as Error)?.message ?? e);
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return 'Sign-in was closed before it finished.';
  if (/popup-blocked/.test(code)) return 'The browser blocked the sign-in window. Allow pop-ups for this site and try again.';
  if (/unauthorized-domain/.test(code)) return "Google sign-in isn't switched on for this website yet (Firebase: add it to Authorized domains).";
  if (/operation-not-allowed|configuration-not-found|CONFIGURATION_NOT_FOUND/i.test(code)) return "Google sign-in isn't switched on yet (Firebase: Authentication → Sign-in method → Google).";
  if (/network/.test(code)) return 'No internet connection. Try again when you are online.';
  return 'Sign-in did not work. Please try again.';
}

// ---------- the app (native): sign in through Safari ----------

let polling: ReturnType<typeof setInterval> | null = null;

function newCode(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('') + Date.now().toString(36);
}

const handoffUrl = (code: string) => `${FS}/handoff/${code}?key=${SYNC_CONFIG.apiKey}`;

/** Check once whether the website has left a session for this code. */
export async function claimHandoff(code: string): Promise<Account | null> {
  const r = await fetch(handoffUrl(code), { cache: 'no-store' });
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok) throw new Error('handoff ' + r.status);
  const j = await r.json();
  const raw = j?.fields?.data?.stringValue;
  if (!raw) return null;
  const a = JSON.parse(raw) as Account;
  // one use only
  await fetch(handoffUrl(code), { method: 'DELETE' }).catch(() => {});
  if (Number(j?.fields?.exp?.integerValue ?? 0) < Date.now()) return null;
  return a;
}

/** Sign in. On the website: Google popup. In the app: opens Safari, then waits. */
export async function signIn(site: string, onWaiting?: () => void): Promise<Account> {
  if (!isNative()) {
    const a = await fromUser(await googlePopup());
    save(a);
    return a;
  }
  const code = newCode();
  window.open(`${site}#signin=${code}`, '_blank');
  onWaiting?.();
  if (polling) clearInterval(polling);
  return new Promise<Account>((resolve, reject) => {
    const started = Date.now();
    const tick = async () => {
      if (Date.now() - started > 15 * 60000) {
        clearInterval(polling!);
        polling = null;
        return reject(new Error('timeout'));
      }
      if (document.visibilityState !== 'visible') return;
      try {
        const a = await claimHandoff(code);
        if (a) {
          clearInterval(polling!);
          polling = null;
          save(a);
          resolve(a);
        }
      } catch {
        /* offline for a moment: keep waiting */
      }
    };
    polling = setInterval(tick, 2500);
    document.addEventListener('visibilitychange', tick);
  });
}

export function stopWaiting() {
  if (polling) clearInterval(polling);
  polling = null;
}

export function signOut() {
  stopWaiting();
  save(null);
}

// ---------- the website, opened by the app: sign in and hand the session back ----------

export function handoffCodeFromHash(): string | null {
  const m = /[#&]signin=([a-z0-9]{24,})/.exec(location.hash);
  return m ? m[1] : null;
}

/** Runs on the website page the app opened: Google popup, then leave the session for the app. */
export async function signInForApp(code: string): Promise<Account> {
  const a = await fromUser(await googlePopup());
  const body = { fields: { data: { stringValue: JSON.stringify(a) }, exp: { integerValue: String(Date.now() + 10 * 60000) } } };
  const r = await fetch(handoffUrl(code), { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${a.idToken}` }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('handoff save ' + r.status);
  return a;
}
