import { Q } from '../engine/rational';

export class Rng {
  private s: number;
  constructor(seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0) {
    this.s = seed >>> 0;
  }
  next(): number {
    // mulberry32
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Integer in [a, b] inclusive. */
  int(a: number, b: number): number {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  /** Nonzero integer in [a, b]. */
  nz(a: number, b: number): number {
    for (;;) {
      const v = this.int(a, b);
      if (v !== 0) return v;
    }
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  bool(p = 0.5) {
    return this.next() < p;
  }
  sign() {
    return this.bool() ? 1 : -1;
  }
  shuffle<T>(arr: T[]): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

/** Build a multiple-choice answer. Distractors equal to the answer or to each other are dropped. */
export function mc(r: Rng, correct: string, distractors: string[], count = 4) {
  const seen = new Set([correct]);
  const ds: string[] = [];
  for (const d of distractors) {
    if (!seen.has(d)) {
      seen.add(d);
      ds.push(d);
    }
    if (ds.length === count - 1) break;
  }
  const options = r.shuffle([correct, ...ds]);
  return { kind: 'choice' as const, options, correct: options.indexOf(correct) };
}

/** Fixed-order multiple choice (e.g. yes/no). */
export function mcFixed(options: string[], correct: number) {
  return { kind: 'choice' as const, options, correct };
}

/** Wrap TeX for inline display. */
export const t = (s: string) => '$' + s + '$';

/** TeX for a number, negative wrapped in parentheses. */
export function p(x: Q | number): string {
  const v = Q.of(x);
  return v.n < 0 ? '(' + v.tex() + ')' : v.tex();
}

/** Signed TeX: "+ 3" or "- 3" */
export function sgn(x: Q | number): string {
  const v = Q.of(x);
  return v.n < 0 ? '- ' + v.abs().tex() : '+ ' + v.tex();
}

/** Money in TeX, exact to the cent. */
export function money(x: Q): string {
  const cents = x.mul(100);
  if (!cents.isInt()) throw new Error('money not in cents: ' + x);
  const c = Math.abs(cents.n);
  const dollars = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}');
  return (cents.n < 0 ? '-' : '') + '\\$' + dollars + (c % 100 ? '.' + String(c % 100).padStart(2, '0') : '');
}

/** Decimal string for a terminating rational. */
export function dec(x: Q): string {
  return x.isInt() ? String(x.n) : x.toDecimalString();
}

export const NAMES = ['Ava', 'Maya', 'Leo', 'Priya', 'Sam', 'Noah', 'Zoe', 'Ravi', 'Mia', 'Kai', 'Anika', 'Eli', 'Sofia', 'Jay'];
