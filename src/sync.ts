// Family sync: progress lives in one Firestore document named by a long random
// family key. Anyone with the family link (…/#f=KEY) shares the same progress,
// so the girls just open the link on any device. No accounts, no passwords.
import { getStore, setStore, Store, Profile, subscribe } from './store';
import { SYNC_CONFIG } from './sync-config';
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

export function familyLink(key = familyKey()): string | null {
  if (!key) return null;
  const base = location.href.split('#')[0];
  return `${base}#f=${key}`;
}

function newKey(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}

function docUrl(key: string) {
  const { projectId, apiKey } = SYNC_CONFIG;
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/families/${key}?key=${apiKey}`;
}

async function pull(key: string): Promise<Store | null | 'missing'> {
  const r = await fetch(docUrl(key));
  if (r.status === 404) return 'missing';
  if (!r.ok) throw new Error('pull ' + r.status);
  const j = await r.json();
  const raw = j?.fields?.data?.stringValue;
  return raw ? (JSON.parse(raw) as Store) : 'missing';
}

async function push(key: string, s: Store) {
  const body = { fields: { data: { stringValue: JSON.stringify(s) }, updatedAt: { integerValue: String(Date.now()) } } };
  const r = await fetch(docUrl(key), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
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
  return {
    ...newer,
    skills,
    log,
    days,
    xp: Math.max(a.xp, b.xp),
    badges: [...new Set([...a.badges, ...b.badges])],
    bestCombo: Math.max(a.bestCombo, b.bestCombo),
    seconds: Math.max(a.seconds, b.seconds),
    fastCount: Math.max(a.fastCount || 0, b.fastCount || 0),
    updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
  };
}

export function mergeStores(local: Store, remote: Store): Store {
  const ids = [...new Set([...local.profiles.map((p) => p.id), ...remote.profiles.map((p) => p.id)])];
  const profiles = ids.map((id) => {
    const a = local.profiles.find((p) => p.id === id);
    const b = remote.profiles.find((p) => p.id === id);
    return a && b ? mergeProfile(a, b) : (a || b)!;
  });
  return { ...local, profiles };
}

// ---------- running sync ----------

let timer: ReturnType<typeof setTimeout> | null = null;
let applyingRemote = false;
let started = false;

async function syncNow() {
  const key = familyKey();
  if (!key || !syncAvailable()) return;
  setStatus('syncing');
  try {
    const remote = await pull(key);
    const merged = remote === 'missing' || !remote ? getStore() : mergeStores(getStore(), remote);
    applyingRemote = true;
    setStore(() => merged);
    applyingRemote = false;
    await push(key, merged);
    setStatus('synced');
  } catch {
    applyingRemote = false;
    setStatus('offline');
  }
}

function schedule(ms = 2500) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(syncNow, ms);
}

/** Call once at startup. Picks up a family key from the link if present. */
export function startSync() {
  if (started) return;
  started = true;
  const m = /[#&]f=([a-z0-9]{16,})/.exec(location.hash);
  if (m) localStorage.setItem(KEY_STORAGE, m[1]);
  if (!syncAvailable() || !familyKey()) return;
  syncNow();
  subscribe(() => {
    if (!applyingRemote) schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncNow();
  });
  window.addEventListener('online', () => syncNow());
}

/** Create a new family link from this device's progress. */
export async function createFamily(): Promise<string> {
  const key = newKey();
  localStorage.setItem(KEY_STORAGE, key);
  started = false;
  startSync();
  return familyLink(key)!;
}

export function leaveFamily() {
  localStorage.removeItem(KEY_STORAGE);
  setStatus('off');
}
