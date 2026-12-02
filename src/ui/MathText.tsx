import katex from 'katex';
import { useMemo } from 'react';

/** Render text containing $inline$ and $$display$$ TeX. "\$" is a literal dollar sign. */
export function MathText({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => renderMixed(text), [text]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Tex({ tex, display }: { tex: string; display?: boolean }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, { throwOnError: false, displayMode: !!display });
    } catch {
      return escapeHtml(tex);
    }
  }, [tex, display]);
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

export function renderMixed(text: string): string {
  const PLACE = '\u0000USD\u0000';
  const src = text.replace(/\\\$/g, PLACE);
  const out: string[] = [];
  const re = /\$\$([^$]+)\$\$|\$([^$]+)\$/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out.push(escapeHtml(src.slice(last, m.index)).replace(new RegExp(PLACE, 'g'), '$'));
    const tex = (m[1] ?? m[2]).replace(new RegExp(PLACE, 'g'), '\\$');
    try {
      out.push(katex.renderToString(tex, { throwOnError: false, displayMode: m[1] !== undefined }));
    } catch {
      out.push(escapeHtml(tex));
    }
    last = m.index + m[0].length;
  }
  out.push(escapeHtml(src.slice(last)).replace(new RegExp(PLACE, 'g'), '$'));
  return out.join('');
}
