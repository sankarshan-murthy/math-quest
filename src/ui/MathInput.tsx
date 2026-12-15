import { useEffect, useRef } from 'react';
import { Node, parse, normalize } from '../engine/parse';
import { parseIneq } from '../engine/check';
import { Tex } from './MathText';

function texOf(n: Node): string {
  switch (n.t) {
    case 'num':
      if (n.lit.includes(' ')) {
        const m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(n.lit);
        if (m) return `${m[1]}${m[2]}\\tfrac{${m[3]}}{${m[4]}}`;
      }
      return n.lit;
    case 'var':
      return n.name === 'pi' ? '\\pi' : n.name;
    case 'add':
      return `${texOf(n.a)} + ${texOf(n.b)}`;
    case 'sub':
      return `${texOf(n.a)} - ${texOf(n.b)}`;
    case 'mul': {
      const a = texOf(n.a), b = texOf(n.b);
      const needDot = !n.implicit && /\d$/.test(a) && /^[\d.]/.test(b);
      if (needDot) return `${a} \\times ${b}`;
      if (n.implicit || /^[a-zA-Z\\(]/.test(b)) return `${a}${b}`;
      return `${a} \\cdot ${b}`;
    }
    case 'div':
      return `\\frac{${texOf(strip(n.a))}}{${texOf(strip(n.b))}}`;
    case 'pow':
      return `${texOf(n.a)}^{${texOf(strip(n.b))}}`;
    case 'neg':
      return `-${texOf(n.a)}`;
    case 'sqrt':
      return `\\sqrt{${texOf(strip(n.a))}}`;
    case 'paren':
      return `\\left(${texOf(n.a)}\\right)`;
  }
}

function strip(n: Node): Node {
  return n.t === 'paren' ? n.a : n;
}

/** Best-effort pretty preview of what the student typed. */
export function previewTex(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const ineq = parseIneq(s);
    if (ineq) return `${ineq.v} ${ineq.op === '<=' ? '\\le' : ineq.op === '>=' ? '\\ge' : ineq.op} ${ineq.value.tex()}`;
    const norm = normalize(s);
    const lhs = /^([a-zA-Z]|[a-z]_?n|f\(x\))\s*=\s*(.*)$/.exec(norm);
    const parts = lhs ? [lhs[2]] : norm.split(/\s*[,;]\s*|\s+or\s+/i);
    const texParts = parts.map((part) => {
      const pp = part.replace(/^\(/, '').replace(/\)$/, '');
      return texOf(parse(parts.length > 1 ? pp : part));
    });
    const body = parts.length > 1 && /^\(.*\)$/.test(norm) ? `(${texParts.join(', ')})` : texParts.join(',\\ ');
    return lhs ? `${lhs[1]} = ${body}` : body;
  } catch {
    return null;
  }
}

const KEYS: { label: string; insert: string; tex?: string }[] = [
  { label: '−', insert: '-' },
  { label: '×', insert: '×' },
  { label: 'a/b', insert: '/' },
  { label: 'x²', insert: '^', tex: 'x^{\\square}' },
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
  { label: '√', insert: '√(' },
  { label: 'π', insert: 'π' },
  { label: 'x', insert: 'x' },
  { label: '≤', insert: '≤' },
  { label: '≥', insert: '≥' },
  { label: ',', insert: ', ' },
];

export function MathInput({ value, onChange, onSubmit, placeholder, disabled, keys = true, keySet, status }: { value: string; onChange: (s: string) => void; onSubmit: () => void; placeholder?: string; disabled?: boolean; keys?: boolean; /** only these keypad keys (by label) */ keySet?: string[]; status?: 'ok' | 'bad' | null }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!disabled) ref.current?.focus({ preventScroll: true });
  }, [disabled]);
  const insert = (txt: string) => {
    const el = ref.current;
    if (!el) return;
    const a = el.selectionStart ?? value.length, b = el.selectionEnd ?? value.length;
    const next = value.slice(0, a) + txt + value.slice(b);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + txt.length, a + txt.length);
    });
  };
  const pv = previewTex(value);
  // the pretty preview only helps when it looks different from what was typed
  const showPreview = /[/^√π]|sqrt|pi|<=|>=/.test(value);
  return (
    <div className={'math-input ' + (status ?? '')}>
      <input
        ref={ref}
        value={value}
        disabled={disabled}
        placeholder={placeholder || 'Type your answer'}
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            // handled here: keep the same keypress from also counting as "Next"
            e.preventDefault();
            e.stopPropagation();
            if (!e.repeat) onSubmit();
          }
        }}
      />
      {showPreview && <div className="preview">{pv ? <Tex tex={pv} /> : <span className="muted">…keep typing</span>}</div>}
      {keys && !disabled && (
        <div className="keypad">
          {KEYS.filter((k) => !keySet || keySet.includes(k.label)).map((k) => (
            <button key={k.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k.insert)}>
              {k.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
