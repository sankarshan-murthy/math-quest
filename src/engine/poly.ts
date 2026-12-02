// Exact Laurent-polynomial canonical form: a map from monomial key -> rational
// coefficient. Two expressions are equivalent iff their canonical forms match.
import { Q } from './rational';
import { Node } from './parse';

export type Mono = Record<string, number>; // var -> exponent (may be negative)
export type Poly = Map<string, { m: Mono; c: Q }>;

export function monoKey(m: Mono): string {
  return Object.keys(m)
    .filter((k) => m[k] !== 0)
    .sort()
    .map((k) => (m[k] === 1 ? k : `${k}^${m[k]}`))
    .join('*');
}

function constPoly(c: Q): Poly {
  const p: Poly = new Map();
  if (c.n !== 0) p.set('', { m: {}, c });
  return p;
}

function addTo(p: Poly, m: Mono, c: Q) {
  const k = monoKey(m);
  const cur = p.get(k);
  const nc = cur ? cur.c.add(c) : c;
  if (nc.n === 0) p.delete(k);
  else p.set(k, { m: cleanMono(m), c: nc });
}

function cleanMono(m: Mono): Mono {
  const r: Mono = {};
  for (const k of Object.keys(m)) if (m[k] !== 0) r[k] = m[k];
  return r;
}

export function padd(a: Poly, b: Poly, sign = 1): Poly {
  const r: Poly = new Map();
  for (const { m, c } of a.values()) addTo(r, m, c);
  for (const { m, c } of b.values()) addTo(r, m, sign === 1 ? c : c.neg());
  return r;
}

export function pmul(a: Poly, b: Poly): Poly {
  const r: Poly = new Map();
  for (const x of a.values())
    for (const y of b.values()) {
      const m: Mono = { ...x.m };
      for (const k of Object.keys(y.m)) m[k] = (m[k] || 0) + y.m[k];
      addTo(r, m, x.c.mul(y.c));
    }
  return r;
}

export function isConst(p: Poly): Q | null {
  if (p.size === 0) return new Q(0);
  if (p.size === 1 && p.has('')) return p.get('')!.c;
  return null;
}

function isSingleMonomial(p: Poly) {
  return p.size === 1;
}

function intSqrt(n: number): number | null {
  if (n < 0) return null;
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
}

/** Canonicalize; returns null if not a (Laurent) polynomial with rational coefficients. */
export function toPoly(n: Node): Poly | null {
  switch (n.t) {
    case 'num':
      return constPoly(n.v);
    case 'var':
      return new Map([[n.name, { m: { [n.name]: 1 }, c: new Q(1) }]]);
    case 'paren':
      return toPoly(n.a);
    case 'neg': {
      const a = toPoly(n.a);
      return a && pmul(a, constPoly(new Q(-1)));
    }
    case 'add':
    case 'sub': {
      const a = toPoly(n.a);
      const b = toPoly(n.b);
      return a && b && padd(a, b, n.t === 'add' ? 1 : -1);
    }
    case 'mul': {
      const a = toPoly(n.a);
      const b = toPoly(n.b);
      return a && b && pmul(a, b);
    }
    case 'div': {
      const a = toPoly(n.a);
      const b = toPoly(n.b);
      if (!a || !b) return null;
      const c = isConst(b);
      if (c) {
        if (c.n === 0) return null;
        return pmul(a, constPoly(c.inv()));
      }
      if (isSingleMonomial(b)) {
        const { m, c: bc } = [...b.values()][0];
        const inv: Mono = {};
        for (const k of Object.keys(m)) inv[k] = -m[k];
        return pmul(a, new Map([[monoKey(inv), { m: inv, c: bc.inv() }]]));
      }
      return null;
    }
    case 'pow': {
      const e = toPoly(n.b);
      const ec = e && isConst(e);
      if (!ec || !ec.isInt() || Math.abs(ec.n) > 20) return null;
      const base = toPoly(n.a);
      if (!base) return null;
      if (ec.n >= 0) {
        let r = constPoly(new Q(1));
        for (let i = 0; i < ec.n; i++) r = pmul(r, base);
        return r;
      }
      const bc = isConst(base);
      if (bc) {
        if (bc.n === 0) return null;
        return constPoly(bc.pow(ec.n));
      }
      if (isSingleMonomial(base)) {
        const { m, c } = [...base.values()][0];
        const mm: Mono = {};
        for (const k of Object.keys(m)) mm[k] = m[k] * ec.n;
        return new Map([[monoKey(mm), { m: mm, c: c.pow(ec.n) }]]);
      }
      return null;
    }
    case 'sqrt': {
      const a = toPoly(n.a);
      const c = a && isConst(a);
      if (!c || c.n < 0) return null;
      const rn = intSqrt(c.n);
      const rd = intSqrt(c.d);
      if (rn === null || rd === null) return null;
      return constPoly(new Q(rn, rd));
    }
  }
}

export function polyEq(a: Poly, b: Poly): boolean {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    const o = b.get(k);
    if (!o || !o.c.eq(v.c)) return false;
  }
  return true;
}

export function degree(p: Poly): number {
  let d = 0;
  for (const { m } of p.values()) d = Math.max(d, Object.values(m).reduce((s, e) => s + e, 0));
  return d;
}
