// Inequality answers (x > 3): tap a sign, type the number, and see it drawn on
// a number line as you go. Nothing to mistype: the variable is filled in.
import { Kit, base } from './kit';
import { IneqOp, numLiteral, opTex } from '../../engine/check';
import { NumberLine } from '../Visual';
import { MathInput } from '../MathInput';
import { Tex } from '../MathText';
import { Q } from '../../engine/rational';
import { sfx } from '../sound';

export type IneqVal = { op: IneqOp | null; num: string };

const SIGNS: { op: IneqOp; label: string; say: string }[] = [
  { op: '<', label: '<', say: 'less than' },
  { op: '>', label: '>', say: 'greater than' },
  { op: '<=', label: '≤', say: 'less than or equal to' },
  { op: '>=', label: '≥', say: 'greater than or equal to' },
];

// if they typed the whole inequality in the box anyway, check what they typed
const text = (v: string, val: IneqVal) => (/[<>≤≥]/.test(val.num) ? val.num : `${v} ${val.op} ${val.num.trim()}`);

export const IneqKit: Kit<'ineq', IneqVal> = {
  ...base,
  empty: () => ({ op: null, num: '' }),
  has: (_a, v) => (v.op !== null || /[<>≤≥]/.test(v.num)) && v.num.trim().length > 0,
  toCheck: (a, v) => text(a.v, v),
  given: (a, v) => (v.op ? text(a.v, v) : v.num),
  fast: (level) => 12 + 5 * level,
  Input: ({ a, value, set, locked, wrong, submit }) => {
    const lit = numLiteral(value.num);
    const n = lit?.v.toNumber();
    const show = (op: IneqOp | null, at: number | undefined) =>
      op && at !== undefined && Math.abs(at) <= 10 ? { from: at, dir: (op[0] === '>' ? 1 : -1) as 1 | -1, open: op.length === 1 } : undefined;
    const theirs = show(value.op, n);
    return (
      <div className="ineq-builder">
        <div className="ineq-row">
          <span className="ineq-var">{a.v}</span>
          <div className="ineq-signs" role="radiogroup" aria-label="Inequality sign">
            {SIGNS.map((s) => (
              <button
                key={s.op}
                type="button"
                role="radio"
                aria-checked={value.op === s.op}
                title={s.say}
                disabled={locked}
                className={'sign' + (value.op === s.op ? ' on' : '')}
                onClick={() => { set({ ...value, op: s.op }); sfx.click(); }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <MathInput value={value.num} onChange={(num) => set({ ...value, num })} onSubmit={submit} placeholder="the number" keySet={['−', 'a/b']} disabled={locked} status={locked ? (wrong ? 'bad' : 'ok') : null} />
        {value.op && (
          <div className="ineq-say muted small">
            <Tex tex={`${a.v} ${opTex(value.op)} ${lit ? lit.v.tex() : '?'}`} /> means {a.v} is {SIGNS.find((s) => s.op === value.op)!.say} {lit ? lit.v.toString() : '…'}
          </div>
        )}
        <NumberLine
          min={-10}
          max={10}
          step={new Q(1)}
          ray={wrong ? show(a.op, a.value.toNumber()) : theirs}
          points={wrong && theirs ? [{ v: theirs.from, label: 'yours', open: theirs.open }] : []}
        />
      </div>
    );
  },
};
