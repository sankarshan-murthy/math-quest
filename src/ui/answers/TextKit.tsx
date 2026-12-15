// Typed answers: numbers, expressions, pairs, sets, inequalities, radicals, scientific notation.
import { Kit, base, AnswerOf } from './kit';
import { MathInput } from '../MathInput';

type TextKind = 'num' | 'expr' | 'approx' | 'pair' | 'set' | 'ineq' | 'radical' | 'sci';

/** Only the keypad keys this question can use (a π key on a slope question is just noise). */
export function keysFor(a: AnswerOf<TextKind>): string[] {
  switch (a.kind) {
    case 'num':
    case 'approx':
      return ['−', 'a/b'];
    case 'pair':
      return ['−', 'a/b', '(', ')', ','];
    case 'set':
      return ['−', 'a/b', '√', ','];
    case 'radical':
      return ['−', '√'];
    case 'sci':
      return ['×', 'x²', '−'];
    case 'ineq':
      return ['−', 'a/b', '≤', '≥'];
    case 'expr': {
      const keys = ['−', 'a/b', 'x²', '(', ')'];
      if (a.vars.includes('x')) keys.push('x');
      if (a.vars.includes('pi')) keys.push('π');
      if (/sqrt/.test(a.value)) keys.push('√');
      return keys;
    }
  }
}

export const TextKit: Kit<TextKind, string> = {
  ...base,
  empty: () => '',
  has: (_a, v) => v.trim().length > 0,
  toCheck: (_a, v) => v,
  given: (_a, v) => v,
  fast: (level) => 12 + 5 * level,
  Input: ({ a, value, set, locked, wrong, submit, placeholder }) => (
    <MathInput value={value} onChange={set} onSubmit={submit} placeholder={placeholder} disabled={locked} keySet={keysFor(a)} status={locked ? (wrong ? 'bad' : 'ok') : null} />
  ),
};
