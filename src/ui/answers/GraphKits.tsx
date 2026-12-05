// Answers given on a picture: a number line, the coordinate plane, an inequality graph.
import { Kit, base } from './kit';
import { NumberLine, CoordPlane, IneqLineInput } from '../Visual';
import { Q } from '../../engine/rational';
import { IneqOp } from '../../engine/check';
import { sfx } from '../sound';

type Pt = { x: number; y: number };

export const NumberLineKit: Kit<'numberline', Q | null> = {
  ...base,
  empty: () => null,
  has: (_a, v) => v !== null,
  toCheck: (_a, v) => v,
  given: (_a, v) => (v ? v.toString() : ''),
  fast: (level) => 9 + 2 * level,
  Input: ({ a, value, set, locked, wrong }) => (
    <NumberLine
      min={a.min}
      max={a.max}
      step={a.step}
      onPick={(v) => { set(v); sfx.click(); }}
      picked={value}
      disabled={locked}
      points={wrong ? [{ v: a.value.toNumber(), label: 'answer' }] : []}
    />
  ),
};

/** Place (and drag) points on the plane. `need` = how many points the answer takes. */
function plotInput(need: number, help: (n: number) => string) {
  return function PlotInput({ value, set, locked, extra }: { value: Pt[]; set: (v: Pt[]) => void; locked: boolean; extra: Parameters<typeof CoordPlane>[0] }) {
    return (
      <div className="plot-wrap">
        <CoordPlane
          {...extra}
          placed={value}
          disabled={locked}
          onPlace={(p) => {
            sfx.click();
            set(need === 1 ? [p] : value.length >= need ? [...value.slice(1), p] : [...value, p]);
          }}
          onMove={(i, p) => set(value.map((q, j) => (j === i ? p : q)))}
        />
        <div className="muted small">{help(value.length)}</div>
        {value.length > 0 && !locked && <button className="ghost small" onClick={() => set([])}>Clear points</button>}
      </div>
    );
  };
}

const PointInput = plotInput(1, () => 'Tap a grid point to plot it. Drag it to move it.');
const LineInput = plotInput(2, (n) => `Tap two grid points on the line (${n}/2). Drag a point to move it.`);

export const PlotPointKit: Kit<'plotPoint', Pt[]> = {
  ...base,
  empty: () => [],
  has: (_a, v) => v.length === 1,
  toCheck: (_a, v) => v[0],
  given: (_a, v) => JSON.stringify(v[0] ?? null),
  fast: (level) => 9 + 2 * level,
  Input: ({ a, value, set, locked, wrong }) => (
    <PointInput value={value} set={set} locked={locked} extra={{ min: -10, max: 10, points: wrong ? [{ x: a.x, y: a.y, label: 'answer', color: '#34d399' }] : [] }} />
  ),
};

export const PlotLineKit: Kit<'plotLine', Pt[]> = {
  ...base,
  empty: () => [],
  has: (_a, v) => v.length === 2,
  toCheck: (_a, v) => v,
  given: (_a, v) => JSON.stringify(v),
  fast: (level) => 14 + 3 * level,
  Input: ({ a, value, set, locked, wrong }) => (
    <LineInput value={value} set={set} locked={locked} extra={{ min: -10, max: 10, drawPlacedLine: true, lines: wrong ? [{ m: a.m.toNumber(), b: a.b.toNumber(), color: '#34d399' }] : [] }} />
  ),
};

type IneqVal = { op: IneqOp; value: number } | null;

export const IneqLineKit: Kit<'ineqLine', IneqVal> = {
  ...base,
  empty: () => null,
  has: (_a, v) => v !== null,
  toCheck: (_a, v) => v,
  given: (_a, v) => JSON.stringify(v),
  fast: (level) => 14 + 3 * level,
  Input: ({ a, value, set, locked }) => <IneqLineInput min={a.min} max={a.max} value={value} onChange={set} disabled={locked} />,
};
