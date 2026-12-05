// Typed answers: numbers, expressions, pairs, sets, inequalities, radicals, scientific notation.
import { Kit, base } from './kit';
import { MathInput } from '../MathInput';

type TextKind = 'num' | 'expr' | 'approx' | 'pair' | 'set' | 'ineq' | 'radical' | 'sci';

export const TextKit: Kit<TextKind, string> = {
  ...base,
  empty: () => '',
  has: (_a, v) => v.trim().length > 0,
  toCheck: (_a, v) => v,
  given: (_a, v) => v,
  fast: (level) => 12 + 5 * level,
  Input: ({ value, set, locked, wrong, submit, placeholder }) => (
    <MathInput value={value} onChange={set} onSubmit={submit} placeholder={placeholder} disabled={locked} status={locked ? (wrong ? 'bad' : 'ok') : null} />
  ),
};
