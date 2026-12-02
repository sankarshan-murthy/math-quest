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

