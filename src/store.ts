// Progress is saved on this device (localStorage). A backup code lets the
// girls move their progress to another device.
import { useEffect, useState } from 'react';
import { SkillState } from './engine/adaptive';
import { Track } from './skills';

export interface Attempt {
  skill: string;
  level: number;
  ok: boolean;
  ts: number;
  prompt?: string;
  given?: string;
  correct?: string;
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  color: string;
  track: Track | null;
  xp: number;
  skills: Record<string, SkillState>;
  skipped: string[];
  log: Attempt[]; // most recent last, capped
  days: Record<string, number>; // YYYY-MM-DD -> questions answered
  badges: string[];
  bestCombo: number;
  /** Old daily goal in questions (no longer shown; the goal is now time) */
  dailyGoal: number;
  /** Daily goal: minutes of practice. Showing up counts, not scores. */
  dailyMinutes: number;
  /** Weekly goal: skills to level up or master this week (Monday to Sunday) */
  weeklyGoal: number;
  /** YYYY-MM-DD -> seconds practiced that day */
  daySecs: Record<string, number>;
  /** YYYY-MM-DD -> skills that went up a level (or got mastered) that day */
  gains: Record<string, string[]>;
  /** Worlds (unit names) added from "Search all worlds"; they join Quick Mix */
  addedWorlds: string[];
  /** Built avatar (people and animals). The emoji avatar is the fallback. */
  look?: Look;
  seconds: number;
  fastCount: number;
  /** Test Prep: the worlds (unit names) to focus on, or null */
  focus: { units: string[]; label: string } | null;
  updatedAt: number;
  /** Per-device running totals, so two devices' work adds up when synced.
   *  'base' holds totals from before this existed. xp/seconds/fastCount = sums. */
  tally?: Record<string, Tally>;
}

export interface Look {
  kind: string;
  skin: string;
  hair: string;
  hairColor: string;
  eyes: string;
  outfit: string;
  outfitColor: string;
  extra: string[];
  bg: string;
}

export interface Tally {
  xp: number;
  seconds: number;
  fastCount: number;
}
const TALLY_FIELDS = ['xp', 'seconds', 'fastCount'] as const;

export function deviceId(): string {
  try {
    let id = localStorage.getItem('mathquest:device');
    if (!id) {
      id = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem('mathquest:device', id);
    }
    return id;
  } catch {
    return 'dmemory';
  }
}

/** The profile's tally, treating old data (no tally) as a shared base. */
export function tallyOf(p: Profile): Record<string, Tally> {
  return p.tally ?? { base: { xp: p.xp || 0, seconds: p.seconds || 0, fastCount: p.fastCount || 0 } };
}

/** Add this device's change in the counted fields to its tally. */
function withTally(before: Profile, after: Profile): Profile {
  const t = { ...tallyOf(before) };
  const me = deviceId();
  const mine = { ...(t[me] ?? { xp: 0, seconds: 0, fastCount: 0 }) };
  let changed = false;
  for (const f of TALLY_FIELDS) {
    const d = (after[f] || 0) - (before[f] || 0);
    if (d) {
      mine[f] += d;
      changed = true;
    }
  }
  if (changed || !before.tally) t[me] = mine;
  return { ...after, tally: t };
}

export interface Store {
  version: 1;
  profiles: Profile[];
  sound: boolean;
  /** ids of kid profiles a parent removed, so syncing doesn't bring them back */
  removed?: string[];
}

const KEY = 'mathquest:v1';

export const AVATARS = ['🦊', '🐼', '🦄', '🐯', '🐙', '🦉', '🐸', '🐧', '🦋', '🐲', '🐬', '🦁', '🐨', '🦖', '🌟', '🚀'];
export const COLORS = ['#a78bfa', '#f472b6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#22d3ee', '#c084fc'];

function newProfile(id: string, name: string, avatar: string, color: string): Profile {
  return { id, name, avatar, color, track: null, xp: 0, skills: {}, skipped: [], log: [], days: {}, badges: [], bestCombo: 0, dailyGoal: 15, dailyMinutes: 10, weeklyGoal: 3, daySecs: {}, gains: {}, addedWorlds: [], seconds: 0, fastCount: 0, focus: null, updatedAt: 0 };
}

/** A parent adds a kid. Returns the new profile's id. */
export function addKid(name: string): string {
  const clean = name.trim().slice(0, 24) || 'Player';
  const id = 'k' + Math.random().toString(36).slice(2, 9);
  const used = new Set(current.profiles.map((p) => p.color));
  const color = COLORS.find((c) => !used.has(c)) ?? COLORS[current.profiles.length % COLORS.length];
  const avatar = AVATARS[current.profiles.length % AVATARS.length];
  setStore((s) => {
    const profiles = [...s.profiles];
    // kids go before the Guest profile
    const g = profiles.findIndex((p) => p.id === 'guest');
    profiles.splice(g < 0 ? profiles.length : g, 0, { ...newProfile(id, clean, avatar, color), updatedAt: Date.now() });
    return { ...s, profiles };
  });
  return id;
}

export function renameKid(id: string, name: string) {
  const clean = name.trim().slice(0, 24);
  if (clean) updateProfile(id, (p) => ({ ...p, name: clean }));
}

/** Remove a kid's profile (and its progress) from this family. */
export function removeKid(id: string) {
  if (id === 'guest') return;
  setStore((s) => ({ ...s, profiles: s.profiles.filter((p) => p.id !== id), removed: [...new Set([...(s.removed ?? []), id])] }));
}

function defaults(): Store {
  return {
    version: 1,
    sound: true,
    // a fresh install: a parent adds their kids (Parent view); Guest is for trying it out
    profiles: [guestProfile()],
  };
}

/** A shared profile for friends and visitors trying the app. */
function guestProfile(): Profile {
  return newProfile('guest', 'Guest', '🐼', '#38bdf8');
}

/** Fill fields added in later versions (old saves, codes and synced copies). */
export function upgrade(p: Profile): Profile {
  const np = { ...newProfile(p.id, p.name, p.avatar, p.color), ...p };
  // the old question goal: 10 questions is about 5 minutes
  if (p.dailyMinutes === undefined && p.dailyGoal) np.dailyMinutes = p.dailyGoal <= 10 ? 5 : p.dailyGoal <= 15 ? 10 : p.dailyGoal <= 25 ? 15 : 20;
  return np;
}

export function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    // (older installs had Lola and Dhara built in; their saved profiles stay as they are)
    const s = JSON.parse(raw) as Store;
    if (!s.profiles?.length) return defaults();
    // fill fields added in later versions
    s.profiles = s.profiles.map((p) => upgrade(p));
    if (!s.profiles.some((p) => p.id === 'guest')) s.profiles.push(guestProfile());
    return s;
  } catch {
    return defaults();
  }
}

let current: Store = typeof localStorage !== 'undefined' ? load() : defaults();
const listeners = new Set<() => void>();

export function getStore() {
  return current;
}

export function setStore(fn: (s: Store) => Store) {
  current = fn(current);
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage full or private mode: keep going in memory */
  }
  listeners.forEach((l) => l());
}

export function updateProfile(id: string, fn: (p: Profile) => Profile) {
  setStore((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...withTally(p, fn(p)), updatedAt: Date.now() } : p)) }));
}

export function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useStore(): Store {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return current;
}

export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Consecutive days (ending today or yesterday) with at least one question. */
export function dayStreak(p: Profile): number {
  let n = 0;
  const d = new Date();
  if (!p.days[today(d)]) d.setDate(d.getDate() - 1);
  while (p.days[today(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function weekXp(p: Profile): number {
  const cutoff = Date.now() - 7 * 86400000;
  // XP isn't logged per attempt; approximate with correct answers this week weighted by level
  return p.log.filter((a) => a.ts > cutoff).reduce((s, a) => s + (a.ok ? 10 + 5 * (a.level - 1) : 2), 0);
}

export function exportCode(p: Profile): string {
  const json = JSON.stringify(p);
  return btoa(unescape(encodeURIComponent(json)));
}

export function importCode(code: string): Profile | null {
  try {
    const p = JSON.parse(decodeURIComponent(escape(atob(code.trim())))) as Profile;
    if (!p.id || !p.name || typeof p.xp !== 'number') return null;
    return upgrade(p);
  } catch {
    return null;
  }
}
