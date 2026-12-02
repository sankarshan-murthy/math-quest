// Randomized correctness tests for every question template.
// For each skill and level we generate many questions and check that:
//  - generation never throws and produces sane, finite numbers
//  - every piece of math (prompt, hints, worked steps, choices) renders in KaTeX
//  - the stored answer is accepted by the checker when typed in a natural form
//  - an INDEPENDENT check (re-reading the math from the prompt itself) agrees
//    with the stored answer wherever that is possible
import katex from 'katex';
import { ALL_SKILLS } from '../src/skills';
import { Rng } from '../src/skills/util';
import { check, Answer } from '../src/engine/check';
import { parse } from '../src/engine/parse';
import { toPoly, polyEq, isConst, Poly } from '../src/engine/poly';
import { Q } from '../src/engine/rational';
import { Question } from '../src/skills/types';
import { studentInput } from '../src/engine/sample';

const N = Number(process.env.SAMPLES || 600);

function texSegments(s: string): string[] {
  const out: string[] = [];
  const re = /\$\$([^$]+)\$\$|\$([^$]+)\$/g;
  let m;
  while ((m = re.exec(s))) out.push(m[1] ?? m[2]);
  return out;
}

function assertKatex(s: string, ctx: string) {
  // unbalanced dollar signs would break rendering
  const dollars = (s.replace(/\\\$/g, '').match(/\$/g) || []).length;
  if (dollars % 2) throw new Error(`Unbalanced $ in ${ctx}: ${s}`);
  for (const seg of texSegments(s.replace(/\\\$/g, 'USD'))) {
    try {
      katex.renderToString(seg.replace(/USD/g, '\\$'), { throwOnError: true });
    } catch (e) {
      throw new Error(`KaTeX failed in ${ctx}: ${seg}\n${(e as Error).message}`);
    }
  }
}

const BAD_TEXT = [/NaN/, /undefined/, /Infinity/, /\[object/, /\+ -\d/, /- -\d/, /\+\s*\+/, /(^|[^0-9.\\a-z])1x/, /(^|[^0-9.])0x/, /\bnull\b/];

function assertText(s: string, ctx: string) {
  for (const re of BAD_TEXT) if (re.test(s)) throw new Error(`Bad text ${re} in ${ctx}: ${s}`);
}

/** Convert the simple TeX we generate into parser input. */
export function texToInput(tex: string): string {
  let s = tex.replace(/(-?)(\d+)\\tfrac\{(\d+)\}\{(\d+)\}/g, '$1(($2)+($3)/($4))');
  const takeGroup = (str: string, i: number): [string, number] => {
    if (str[i] !== '{') return [str[i], i + 1];
    let depth = 0;
    for (let j = i; j < str.length; j++) {
      if (str[j] === '{') depth++;
      else if (str[j] === '}') {
        depth--;
        if (depth === 0) return [str.slice(i + 1, j), j + 1];
      }
    }
    throw new Error('unbalanced');
  };
  for (;;) {
    const m = /\\(dfrac|tfrac|frac)/.exec(s);
    if (!m) break;
    const i = m.index + m[0].length;
    const [a, j] = takeGroup(s, i);
    const [b, k] = takeGroup(s, j);
    s = s.slice(0, m.index) + `((${a})/(${b}))` + s.slice(k);
  }
  for (;;) {
    const i = s.indexOf('^{');
    if (i < 0) break;
    const [a, k] = takeGroup(s, i + 1);
    s = s.slice(0, i) + `^(${a})` + s.slice(k);
  }
  for (;;) {
    const i = s.indexOf('\\sqrt{');
    if (i < 0) break;
    const [a, k] = takeGroup(s, i + 5);
    s = s.slice(0, i) + `sqrt(${a})` + s.slice(k);
  }
  return s
    .replace(/\\left|\\right/g, '')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\[,;!]|\\quad/g, ' ')
    .replace(/\\pi/g, 'pi');
}

function polyOfTex(tex: string): Poly {
  const p = toPoly(parse(texToInput(tex)));
  if (!p) throw new Error('not a polynomial: ' + tex);
  return p;
}

function substitute(tex: string, vals: Record<string, Q>): Q {
  const p = polyOfTex(tex);
  let total = new Q(0);
  for (const { m, c } of p.values()) {
    let term = c;
    for (const v of Object.keys(m)) term = term.mul(vals[v].pow(m[v]));
    total = total.add(term);
  }
  return total;
}

function sanityAnswer(a: Answer, ctx: string) {
  const big = (x: Q) => Math.abs(x.n) > 1e7 || x.d > 1e6;
  switch (a.kind) {
    case 'num':
      if (big(a.value)) throw new Error(`Huge answer ${a.value} in ${ctx}`);
      break;
    case 'choice': {
      if (a.options.length < 2) throw new Error(`Too few choices in ${ctx}`);
      if (new Set(a.options).size !== a.options.length) throw new Error(`Duplicate choices in ${ctx}`);
      if (a.correct < 0 || a.correct >= a.options.length) throw new Error(`Bad correct index in ${ctx}`);
      break;
    }
    case 'set':
      for (const v of a.values) if (big(v)) throw new Error('huge set value');
      if (new Set(a.values.map(String)).size !== a.values.length) throw new Error(`Duplicate set values in ${ctx}`);
      break;
    case 'numberline':
      if (a.value.toNumber() < a.min || a.value.toNumber() > a.max) throw new Error(`Number line value off the line in ${ctx}`);
      break;
    case 'plotPoint':
      if (Math.abs(a.x) > 10 || Math.abs(a.y) > 10) throw new Error(`Point off grid in ${ctx}`);
      break;
    case 'plotLine': {
      const y0 = a.b.toNumber(), y1 = a.m.mul(a.m.d).add(a.b).toNumber();
      if (Math.abs(y0) > 10 || Math.abs(y1) > 10 || !a.b.isInt()) throw new Error(`Line not plottable on grid in ${ctx}`);
      break;
    }
    case 'ineqLine':
      if (a.value < a.min || a.value > a.max) throw new Error(`Inequality endpoint off the line in ${ctx}`);
      break;
  }
}

/** Independent re-derivation of the answer from the prompt text, where we can. */
function independent(skillId: string, qn: Question): void {
  const segs = texSegments(qn.prompt);
  const a = qn.answer;
  const eqs = segs.filter((s) => s.includes('=') && !/\\le|\\ge|<|>/.test(s));
  if ((/^(Calculate|Evaluate): /.test(qn.prompt) || /^Divide: /.test(qn.prompt)) && a.kind === 'num' && !/sqrt\[3\]|\||lvert/.test(segs[0])) {
    const v = isConst(polyOfTex(segs[0]))!;
    expect(v.eq(a.value), `${skillId}: ${qn.prompt} -> ${a.value}`).toBe(true);
  }
  if (/^Solve for x: /.test(qn.prompt) && a.kind === 'num') {
    const [L, R] = eqs[0].split('=');
    expect(substitute(L, { x: a.value }).eq(substitute(R, { x: a.value })), `${skillId}: ${qn.prompt}`).toBe(true);
  }
  if (/^Solve (by factoring: |the system|with the|Use the quadratic)|^Solve: |^Use the quadratic/.test(qn.prompt) && (a.kind === 'set' || a.kind === 'pair') && !/\||lvert/.test(qn.prompt)) {
    const vals = a.kind === 'set' ? a.values.map((x) => ({ x, y: new Q(0) })) : [{ x: a.x, y: a.y }];
    for (const eq of eqs) {
      const [L, R] = eq.split('=');
      for (const v of vals) expect(substitute(L, v).eq(substitute(R, v)), `${skillId}: ${qn.prompt} at ${v.x}`).toBe(true);
    }
    if (a.kind === 'set' && eqs.length === 1) {
      // count of solutions must match the degree / discriminant
      const [L, R] = eqs[0].split('=');
      const P = polyOfTex(`${L} - (${R})`);
      const A = P.get('x^2')?.c ?? new Q(0), B = P.get('x')?.c ?? new Q(0), C = P.get('')?.c ?? new Q(0);
      if (A.n !== 0) {
        const D = B.mul(B).sub(A.mul(C).mul(4));
        expect(a.values.length, `${skillId}: solution count for ${qn.prompt}`).toBe(D.n > 0 ? 2 : D.n === 0 ? 1 : 0);
      }
    }
  }
  if (/^(Factor|Factor completely|Multiply|Simplify): /.test(qn.prompt) && a.kind === 'expr') {
    const promptPoly = polyOfTex(segs[0]);
    const ansPoly = toPoly(parse(a.value))!;
    expect(polyEq(promptPoly, ansPoly), `${skillId}: ${qn.prompt} vs ${a.value}`).toBe(true);
  }
  if (/^Simplify(, using only positive exponents)?: /.test(qn.prompt) && a.kind === 'radical') {
    const v = Math.sqrt(0); void v;
  }
}

describe.each(ALL_SKILLS.map((s) => [s.id, s] as const))('skill %s', (_id, skill) => {
  for (let level = 1; level <= 5; level++) {
    it(`level ${level}: ${N} random questions are well-formed and correct`, () => {
      for (let i = 0; i < N; i++) {
        const seed = level * 100003 + i * 7919 + skill.id.length * 31;
        const r = new Rng(seed);
        const ctx = `${skill.id} L${level} seed ${seed}`;
        const qn = skill.gen(level, r);
        expect(qn.prompt.length, ctx).toBeGreaterThan(5);
        expect(qn.steps.length, ctx + ' has worked steps').toBeGreaterThan(0);
        expect(qn.hints.length, ctx + ' has hints').toBeGreaterThan(0);
        for (const s of [qn.prompt, ...qn.hints, ...qn.steps]) {
          assertText(s, ctx);
          assertKatex(s, ctx);
        }
        if (qn.answer.kind === 'choice') for (const o of qn.answer.options) assertKatex(o.includes('$') ? o : '$' + o + '$', ctx + ' option');
        sanityAnswer(qn.answer, ctx);
        const input = studentInput(qn.answer);
        const res = check(qn.answer, input);
        expect(res.ok, `${ctx}: correct answer ${JSON.stringify(input)} rejected (${res.msg}) for: ${qn.prompt}`).toBe(true);
        independent(skill.id, qn);
      }
    });
  }
});

describe('wrong answers are rejected', () => {
  it('off-by-one numeric answers never pass', () => {
    for (const skill of ALL_SKILLS) {
      for (let level = 1; level <= 5; level++) {
        for (let i = 0; i < 50; i++) {
          const qn = skill.gen(level, new Rng(i * 31 + level));
          const a = qn.answer;
          if (a.kind === 'num') expect(check(a, a.value.add(1).toString()).ok).toBe(false);
          if (a.kind === 'choice') {
            for (let k = 0; k < a.options.length; k++) if (k !== a.correct) expect(check(a, k).ok).toBe(false);
          }
          if (a.kind === 'pair') expect(check(a, `(${a.y.add(1)}, ${a.x})`).ok).toBe(false);
        }
      }
    }
  });
});
