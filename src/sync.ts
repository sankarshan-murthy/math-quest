// Family sync: progress lives in one Firestore document named by a long random
// family key. Anyone with the family link (…/#f=KEY) shares the same progress,
// so the girls just open the link on any device. No accounts, no passwords.
import { getStore, setStore, Store, Profile, subscribe, tallyOf, Tally, upgrade } from './store';
import { SYNC_CONFIG } from './sync-config';
import { account, accountDoc, idToken, onAccount } from './account';
import { SkillState } from './engine/adaptive';

const KEY_STORAGE = 'mathquest:family';
export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline';

let status: SyncStatus = 'off';
const statusListeners = new Set<(s: SyncStatus) => void>();
function setStatus(s: SyncStatus) {
  status = s;
  statusListeners.forEach((l) => l(s));
}
export function onStatus(l: (s: SyncStatus) => void) {
  statusListeners.add(l);
  l(status);
  return () => statusListeners.delete(l);
}

export const syncAvailable = () => !!(SYNC_CONFIG.apiKey && SYNC_CONFIG.projectId);

export function familyKey(): string | null {
  return localStorage.getItem(KEY_STORAGE);
}

/** Where the website lives: inside the iOS app, links must point here. */
export const SITE = 'https://sankarshan-murthy.github.io/math-quest/';

export function familyLink(key = familyKey()): string | null {
  if (!key) return null;
  const base = location.protocol === 'https:' && !isNativeApp() ? location.href.split('#')[0] : SITE;
  return `${base}#f=${key}`;
}

export function isNativeApp(): boolean {
  return !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
}

/** Join a family from a pasted link (or just the key). Returns false if it isn't one. */
export async function joinFamily(text: string): Promise<boolean> {
  const m = /(?:f=)?([a-z0-9]{20,})/.exec(text.trim());
  if (!m || !syncAvailable()) return false;
  localStorage.setItem(KEY_STORAGE, m[1]);
  startSync();
  await syncNow();
  return true;
}

function newKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}

function docUrl(key: string) {
  const { projectId, apiKey } = SYNC_CONFIG;
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/families/${key}?key=${apiKey}`;
}

/** Where progress is saved: the parent's account when signed in, else the family link. */
interface Target {
  url: string;
  headers: Record<string, string>;
}

async function target(): Promise<Target | null> {
  const a = account();
  if (a) {
    const tok = await idToken();
    if (tok) return { url: accountDoc(a), headers: { Authorization: `Bearer ${tok}` } };
  }
  const key = familyKey();
  return key ? { url: docUrl(key), headers: {} } : null;
}

/** Syncing is on when a parent is signed in or the device joined a family link. */
export const syncing = () => !!(account() || familyKey());

async function pull(t: Target): Promise<Store | null | 'missing'> {
  const r = await fetch(t.url, { cache: 'no-store', headers: t.headers });
  if (r.status === 404) return 'missing';
  if (!r.ok) throw new Error('pull ' + r.status);
  const j = await r.json();
  const raw = j?.fields?.data?.stringValue;
  return raw ? (JSON.parse(raw) as Store) : 'missing';
}

async function push(t: Target, s: Store, keepalive = false) {
  const body = { fields: { data: { stringValue: JSON.stringify(s) }, updatedAt: { integerValue: String(Date.now()) } } };
  const r = await fetch(t.url, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...t.headers }, body: JSON.stringify(body), keepalive: keepalive && JSON.stringify(body).length < 60000 });
  if (!r.ok) throw new Error('push ' + r.status);
}

// ---------- merging two copies of the progress ----------

function mergeSkill(a?: SkillState, b?: SkillState): SkillState | undefined {
  if (!a) return b;
  if (!b) return a;
  const newer = (b.lastSeen || 0) > (a.lastSeen || 0) ? b : a;
  return { ...newer, attempts: Math.max(a.attempts, b.attempts), correct: Math.max(a.correct, b.correct), mastered: a.mastered || b.mastered };
}

export function mergeProfile(a: Profile, b: Profile): Profile {
  const newer = (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a;
  const skills: Record<string, SkillState> = {};
  for (const id of new Set([...Object.keys(a.skills), ...Object.keys(b.skills)])) skills[id] = mergeSkill(a.skills[id], b.skills[id])!;
  const seen = new Set<string>();
  const log = [...a.log, ...b.log]
    .filter((x) => {
      const k = `${x.ts}|${x.skill}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((x, y) => x.ts - y.ts)
    .slice(-300);
  const days: Record<string, number> = { ...a.days };
  for (const [d, n] of Object.entries(b.days)) days[d] = Math.max(days[d] || 0, n);
  const daySecs: Record<string, number> = { ...(a.daySecs ?? {}) };
  for (const [d, n] of Object.entries(b.daySecs ?? {})) daySecs[d] = Math.max(daySecs[d] || 0, n);
  const gains: Record<string, string[]> = { ...(a.gains ?? {}) };
  for (const [d, ids] of Object.entries(b.gains ?? {})) gains[d] = [...new Set([...(gains[d] ?? []), ...ids])];
  return {
    ...newer,
    skills,
    log,
    days,
    daySecs,
    gains,
    ...mergeTally(a, b),
    badges: [...new Set([...a.badges, ...b.badges])],
    bestCombo: Math.max(a.bestCombo, b.bestCombo),
    updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
  };
}

/** Each device only ever adds to its own counter, so taking the larger copy of
 *  every device's counter and summing them counts all work exactly once. */
function mergeTally(a: Profile, b: Profile) {
  const ta = tallyOf(a), tb = tallyOf(b);
  const tally: Record<string, Tally> = {};
  for (const k of new Set([...Object.keys(ta), ...Object.keys(tb)])) {
    const x = ta[k], y = tb[k];
    tally[k] = !x ? y : !y ? x : { xp: Math.max(x.xp, y.xp), seconds: Math.max(x.seconds, y.seconds), fastCount: Math.max(x.fastCount, y.fastCount) };
  }
  const sum = (f: keyof Tally) => Object.values(tally).reduce((s, t) => s + (t[f] || 0), 0);
  return { tally, xp: sum('xp'), seconds: sum('seconds'), fastCount: sum('fastCount') };
}

export function mergeStores(local: Store, remote: Store): Store {
  const removed = [...new Set([...(local.removed ?? []), ...(remote.removed ?? [])])];
  const ids = [...new Set([...local.profiles.map((p) => p.id), ...remote.profiles.map((p) => p.id)])].filter((id) => !removed.includes(id));
  const profiles = ids.map((id) => {
    const a = local.profiles.find((p) => p.id === id);
    const b = remote.profiles.find((p) => p.id === id);
    return upgrade(a && b ? mergeProfile(a, b) : (a || b)!);
  });
  // kids first, Guest last
  profiles.sort((x, y) => Number(x.id === 'guest') - Number(y.id === 'guest'));
  return { ...local, profiles, ...(removed.length ? { removed } : {}) };
}

// ---------- running sync ----------

let timer: ReturnType<typeof setTimeout> | null = null;
let applyingRemote = false;
let started = false;
let inFlight: Promise<void> | null = null;
let again = false;

/** Pull, merge, save locally, push. Calls never overlap; a call made while one
 *  is running makes it run once more afterwards. */
export function syncNow(opts: { keepalive?: boolean } = {}): Promise<void> {
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = (async () => {
    do {
      again = false;
      await syncOnce(opts.keepalive);
    } while (again);
  })().finally(() => (inFlight = null));
  return inFlight;
}

async function syncOnce(keepalive = false) {
  if (!syncing() || !syncAvailable()) return;
  setStatus('syncing');
  try {
    const t = await target();
    if (!t) return setStatus('off');
    const remote = await pull(t);
    const merged = remote === 'missing' || !remote ? getStore() : mergeStores(getStore(), remote);
    applyingRemote = true;
    setStore(() => merged);
    applyingRemote = false;
    await push(t, merged, keepalive);
    setStatus('synced');
  } catch {
    applyingRemote = false;
    setStatus('offline');
  }
}

function schedule(ms = 1200) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => syncNow(), ms);
}

function joinFromHash(): boolean {
  const m = /[#&]f=([a-z0-9]{16,})/.exec(location.hash);
  if (!m) return false;
  const changed = localStorage.getItem(KEY_STORAGE) !== m[1];
  localStorage.setItem(KEY_STORAGE, m[1]);
  return changed;
}

/** Call once at startup. Picks up a family key from the link if present. */
export function startSync() {
  if (started) return;
  started = true;
  joinFromHash();
  if (!syncAvailable()) return;
  if (syncing()) syncNow();
  subscribe(() => {
    if (!applyingRemote && syncing()) schedule();
  });
  // signing in merges this device's progress into the parent's account
  onAccount((a) => (a ? syncNow() : !familyKey() && setStatus('off')));
  // the link pasted into a tab that already has the app open
  window.addEventListener('hashchange', () => {
    if (joinFromHash()) syncNow();
  });
  document.addEventListener('visibilitychange', () => {
    if (!syncing()) return;
    // leaving: send this device's work right away; coming back: fetch the latest
    syncNow({ keepalive: document.visibilityState === 'hidden' });
  });
  window.addEventListener('pagehide', () => syncing() && syncNow({ keepalive: true }));
  window.addEventListener('focus', () => syncing() && syncNow());
  window.addEventListener('online', () => syncing() && syncNow());
  // two devices open at once: pick up the other one's work every half minute
  setInterval(() => {
    if (syncing() && document.visibilityState === 'visible') syncNow();
  }, 30000);
}

/** Create a new family link from this device's progress. */
export async function createFamily(): Promise<string> {
  const key = newKey();
  localStorage.setItem(KEY_STORAGE, key);
  startSync();
  await syncNow();
  return familyLink(key)!;
}

export function leaveFamily() {
  localStorage.removeItem(KEY_STORAGE);
  if (!account()) setStatus('off');
}
