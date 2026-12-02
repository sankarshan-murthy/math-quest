// Exact rational arithmetic. Every answer in the app is computed with this,
// never with floating point, so 1/3 stays 1/3.

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function safe(n: number): number {
  if (!Number.isSafeInteger(n)) throw new Error('Rational overflow: ' + n);
  return n;
}

export class Q {
  readonly n: number;
  readonly d: number;

  constructor(n: number, d = 1) {
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error(`Q needs integers, got ${n}/${d}`);
    if (d === 0) throw new Error('Division by zero');
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1;
    this.n = safe(n / g) + 0; // +0 turns -0 into 0
    this.d = safe(d / g);
  }

  static of(x: number | Q): Q {
    if (x instanceof Q) return x;
    if (Number.isInteger(x)) return new Q(x, 1);
    throw new Error('Q.of needs an integer, got ' + x);
  }

  /** Parse an exact decimal string like "-2.375" into a rational. */
  static fromDecimalString(s: string): Q {
    const m = /^(-?)(\d*)\.?(\d*)$/.exec(s.trim());
    if (!m || (m[2] === '' && m[3] === '')) throw new Error('Bad decimal ' + s);
    const sign = m[1] === '-' ? -1 : 1;
    const whole = m[2] || '0';
    const frac = m[3] || '';
    const d = 10 ** frac.length;
    return new Q(sign * (Number(whole) * d + Number(frac || '0')), d);
  }

  add(o: Q | number): Q {
    const b = Q.of(o);
    return new Q(safe(this.n * b.d + b.n * this.d), safe(this.d * b.d));
  }
  sub(o: Q | number): Q {
    const b = Q.of(o);
    return new Q(safe(this.n * b.d - b.n * this.d), safe(this.d * b.d));
  }
  mul(o: Q | number): Q {
    const b = Q.of(o);
    return new Q(safe(this.n * b.n), safe(this.d * b.d));
  }
  div(o: Q | number): Q {
    const b = Q.of(o);
    if (b.n === 0) throw new Error('Division by zero');
    return new Q(safe(this.n * b.d), safe(this.d * b.n));
  }
  neg(): Q {
    return new Q(-this.n, this.d);
  }
  abs(): Q {
    return new Q(Math.abs(this.n), this.d);
  }
  inv(): Q {
    return Q.of(1).div(this);
  }
  /** Integer powers only. */
  pow(k: number): Q {
    if (!Number.isInteger(k)) throw new Error('Non-integer power');
    if (k < 0) return this.inv().pow(-k);
    let r = Q.of(1);
    for (let i = 0; i < k; i++) r = r.mul(this);
    return r;
  }
  eq(o: Q | number): boolean {
    const b = Q.of(o);
    return this.n === b.n && this.d === b.d;
  }
  cmp(o: Q | number): number {
    const b = Q.of(o);
    return Math.sign(this.n * b.d - b.n * this.d);
  }
  lt(o: Q | number) {
    return this.cmp(o) < 0;
  }
  gt(o: Q | number) {
    return this.cmp(o) > 0;
  }
  isInt(): boolean {
    return this.d === 1;
  }
  sign(): number {
    return Math.sign(this.n);
  }
  toNumber(): number {
    return this.n / this.d;
  }
  /** True when the decimal expansion terminates (denominator is 2^a 5^b). */
  isTerminating(): boolean {
    let d = this.d;
    while (d % 2 === 0) d /= 2;
    while (d % 5 === 0) d /= 5;
    return d === 1;
  }
  /** Exact decimal string; only valid if isTerminating(). */
  toDecimalString(): string {
    if (!this.isTerminating()) throw new Error('Not terminating');
    let digits = 0;
    let d = this.d;
    while (d !== 1) {
      if (d % 10 === 0) d /= 10;
      else if (d % 2 === 0) d /= 2;
      else d /= 5;
      digits++;
    }
    // shift enough digits
    let k = 0;
    while (!new Q(this.n * 10 ** k, this.d).isInt()) k++;
    const scaled = Math.abs(new Q(this.n * 10 ** k, this.d).n);
    let s = String(scaled).padStart(k + 1, '0');
    if (k > 0) s = s.slice(0, s.length - k) + '.' + s.slice(s.length - k);
    return (this.n < 0 ? '-' : '') + s;
  }
  toString(): string {
    return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`;
  }
  /** LaTeX: integers plain, fractions as \frac, negative sign outside. */
  tex(): string {
    if (this.d === 1) return String(this.n);
    const s = this.n < 0 ? '-' : '';
    return `${s}\\frac{${Math.abs(this.n)}}{${this.d}}`;
  }
  /** LaTeX as mixed number when improper. */
  mixedTex(): string {
    if (this.d === 1 || Math.abs(this.n) < this.d) return this.tex();
    const s = this.n < 0 ? '-' : '';
    const a = Math.abs(this.n);
    return `${s}${Math.floor(a / this.d)}\\tfrac{${a % this.d}}{${this.d}}`;
  }
}

export const q = (n: number, d = 1) => new Q(n, d);
