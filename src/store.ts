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
  dailyGoal: number;
  seconds: number;
  fastCount: number;
  /** Test Prep: the worlds (unit names) to focus on, or null */
  focus: { units: string[]; label: string } | null;
  updatedAt: number;
}

export interface Store {
  version: 1;
  profiles: Profile[];
  sound: boolean;
}

const KEY = 'mathquest:v1';

export const AVATARS = ['🦊', '🐼', '🦄', '🐯', '🐙', '🦉', '🐸', '🐧', '🦋', '🐲', '🐬', '🦁', '🐨', '🦖', '🌟', '🚀'];
export const COLORS = ['#a78bfa', '#f472b6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#22d3ee', '#c084fc'];

function newProfile(id: string, name: string, avatar: string, color: string): Profile {
  return { id, name, avatar, color, track: null, xp: 0, skills: {}, skipped: [], log: [], days: {}, badges: [], bestCombo: 0, dailyGoal: 15, seconds: 0, fastCount: 0, focus: null, updatedAt: 0 };
}

function defaults(): Store {
  return {
    version: 1,
    sound: true,
    profiles: [newProfile('lola', 'Lola', '🦊', '#f472b6'), newProfile('dhara', 'Dhara', '🦄', '#a78bfa')],
  };
}

export function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const s = JSON.parse(raw) as Store;
    if (!s.profiles?.length) return defaults();
    // fill fields added in later versions
    s.profiles = s.profiles.map((p) => ({ ...newProfile(p.id, p.name, p.avatar, p.color), ...p }));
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
  setStore((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...fn(p), updatedAt: Date.now() } : p)) }));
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
    return p;
  } catch {
    return null;
  }
}
