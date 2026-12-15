// Multiple choice, with text options or picture options (small graphs and figures).
import { Kit, base } from './kit';
import { MathText } from '../MathText';
import { VisualView } from '../Visual';
import { sfx } from '../sound';

export const optText = (o: string) => (o.includes('$') ? o : /\\|\^|_/.test(o) ? `$${o}$` : o);

export const ChoiceKit: Kit<'choice', number | null> = {
  ...base,
  empty: () => null,
  has: (_a, v) => v !== null,
  toCheck: (_a, v) => v,
  given: (a, v) => (v !== null ? a.options[v] : ''),
  fast: (level, a) => (a.pics ? 10 + 3 * level : 7 + 2 * level),
  // after one wrong pick there are fewer options left to guess from
  guess: (a, attempt) => 1 / Math.max(1, a.options.length - (attempt - 1)),
  // with only two options, a second try would be a free answer
  tries: (a) => (a.options.length <= 2 ? 1 : 2),
  Input: ({ a, value, set, locked }) => {
    const cls = (i: number) =>
      'choice' + (a.pics ? ' pic' : '') + (value === i ? ' sel' : '') + (locked && i === a.correct ? ' correct' : '') + (locked && value === i && i !== a.correct ? ' incorrect' : '');
    return (
      <div className={'choices' + (a.pics ? ' pics' : '')}>
        {a.options.map((o, i) => (
          <button key={i} disabled={locked} className={cls(i)} onClick={() => { set(i); sfx.click(); }}>
            <span className="key">{i + 1}</span>
            {a.pics ? (
              <span className="pic-body">
                <VisualView v={a.pics[i]} />
                <span className="pic-label"><MathText text={optText(o)} /></span>
              </span>
            ) : (
              <MathText text={optText(o)} />
            )}
          </button>
        ))}
      </div>
    );
  },
};
