import { useState } from 'react';
import { Visual, Figure, Pt } from '../skills/types';
import { Q } from '../engine/rational';
import { IneqOp } from '../engine/check';
import { MathText } from './MathText';

const INK = '#e2e8f0';
const DIM = 'rgba(226,232,240,0.25)';
const ACCENT = '#facc15';

// ---------- Number line ----------

interface NLProps {
  min: number;
  max: number;
  step: Q; // tick spacing
  points?: { v: number; label?: string; open?: boolean }[];
  ray?: { from: number; dir: 1 | -1; open: boolean };
  onPick?: (v: Q) => void;
  picked?: Q | null;
  disabled?: boolean;
}

export function NumberLine({ min, max, step, points = [], ray, onPick, picked, disabled }: NLProps) {
  const W = 640, H = 110, pad = 34;
  const x = (v: number) => pad + ((v - min) / (max - min)) * (W - 2 * pad);
  const ticks: Q[] = [];
  for (let k = Math.ceil(min / step.toNumber() - 1e-9); k * step.toNumber() <= max + 1e-9; k++) ticks.push(step.mul(k));
  const [hover, setHover] = useState<Q | null>(null);
  const snap = (clientX: number, rect: DOMRect) => {
    const vx = ((clientX - rect.left) / rect.width) * W;
    const v = min + ((vx - pad) / (W - 2 * pad)) * (max - min);
    let best = ticks[0];
    for (const t of ticks) if (Math.abs(t.toNumber() - v) < Math.abs(best.toNumber() - v)) best = t;
    return best;
  };
  const y = 60;
  return (
    <svg
      className={'nl' + (onPick && !disabled ? ' interactive' : '')}
      viewBox={`0 0 ${W} ${H}`}
      onMouseMove={(e) => onPick && !disabled && setHover(snap(e.clientX, e.currentTarget.getBoundingClientRect()))}
      onMouseLeave={() => setHover(null)}
      onClick={(e) => onPick && !disabled && onPick(snap(e.clientX, e.currentTarget.getBoundingClientRect()))}
    >
      <defs>
        <marker id="arrowR" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill={INK} />
        </marker>
      </defs>
      <line x1={pad - 22} y1={y} x2={W - pad + 22} y2={y} stroke={INK} strokeWidth={2.5} markerEnd="url(#arrowR)" markerStart="url(#arrowR)" style={{ markerStart: 'url(#arrowR)' }} />
      {ticks.map((t, i) => {
        const isInt = t.isInt();
        return (
          <g key={i}>
            <line x1={x(t.toNumber())} y1={y - (isInt ? 12 : 7)} x2={x(t.toNumber())} y2={y + (isInt ? 12 : 7)} stroke={isInt ? INK : DIM} strokeWidth={isInt ? 2 : 1.5} />
            {isInt && (
              <text x={x(t.toNumber())} y={y + 34} fill={INK} fontSize={16} textAnchor="middle" fontWeight={t.n === 0 ? 800 : 500}>
                {t.n}
              </text>
            )}
          </g>
        );
      })}
      {ray && (
        <g>
          <line x1={x(ray.from)} y1={y} x2={ray.dir > 0 ? W - pad + 18 : pad - 18} y2={y} stroke={ACCENT} strokeWidth={7} strokeLinecap="round" opacity={0.85} />
          <circle cx={x(ray.from)} cy={y} r={10} fill={ray.open ? '#0f172a' : ACCENT} stroke={ACCENT} strokeWidth={4} />
        </g>
      )}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(p.v)} cy={y} r={8} fill={p.open ? 'none' : '#38bdf8'} stroke="#38bdf8" strokeWidth={3} />
          {p.label && (
            <text x={x(p.v)} y={y - 20} fill="#38bdf8" fontSize={14} textAnchor="middle" fontWeight={700}>
              {p.label}
            </text>
          )}
        </g>
      ))}
      {hover && !picked?.eq(hover) && <circle cx={x(hover.toNumber())} cy={y} r={9} fill="rgba(250,204,21,0.35)" />}
      {picked && (
        <g className="pop">
          <circle cx={x(picked.toNumber())} cy={y} r={11} fill={ACCENT} stroke="#fff" strokeWidth={3} />
          <path d={`M${x(picked.toNumber())},${y - 16} l-8,-14 h16 z`} fill={ACCENT} />
        </g>
      )}
    </svg>
  );
}

// ---------- Inequality graphing on a number line ----------

export function IneqLineInput({ min, max, value, onChange, disabled }: { min: number; max: number; value: { op: IneqOp; value: number } | null; onChange: (v: { op: IneqOp; value: number }) => void; disabled?: boolean }) {
  const [pt, setPt] = useState<number | null>(value?.value ?? null);
  const [closed, setClosed] = useState(value ? value.op.length === 2 : false);
  const [dir, setDir] = useState<1 | -1>(value ? (value.op[0] === '>' ? 1 : -1) : 1);
  const emit = (p: number | null, c: boolean, d: 1 | -1) => {
    if (p === null) return;
    const op = (d > 0 ? '>' : '<') + (c ? '=' : '');
    onChange({ op: op as IneqOp, value: p });
  };
  return (
    <div className="ineq-input">
      <NumberLine
        min={min}
        max={max}
        step={new Q(1)}
        ray={pt !== null ? { from: pt, dir, open: !closed } : undefined}
        onPick={(v) => {
          setPt(v.n);
          emit(v.n, closed, dir);
        }}
        disabled={disabled}
      />
      <div className="ineq-controls">
        <span className="muted">1. Tap the number line to place the circle.</span>
        <div className="seg">
          <button className={!closed ? 'on' : ''} disabled={disabled} onClick={() => { setClosed(false); emit(pt, false, dir); }}>○ Open</button>
          <button className={closed ? 'on' : ''} disabled={disabled} onClick={() => { setClosed(true); emit(pt, true, dir); }}>● Closed</button>
        </div>
        <div className="seg">
          <button className={dir < 0 ? 'on' : ''} disabled={disabled} onClick={() => { setDir(-1); emit(pt, closed, -1); }}>← Shade left</button>
          <button className={dir > 0 ? 'on' : ''} disabled={disabled} onClick={() => { setDir(1); emit(pt, closed, 1); }}>Shade right →</button>
        </div>
      </div>
    </div>
  );
}

// ---------- Coordinate plane ----------

type XY = { x: number; y: number };

interface PlaneProps {
  min: number;
  max: number;
  points?: { x: number; y: number; label?: string; color?: string }[];
  lines?: { m: number; b: number; color?: string }[];
  polygon?: XY[];
  /** extra shapes: labelled polygons (e.g. a figure and its image) */
  polygons?: { pts: XY[]; color?: string; labels?: string[]; dashed?: boolean }[];
  segments?: { a: XY; b: XY; color?: string; ends?: boolean }[];
  /** y = a(x - h)^2 + k */
  parabolas?: { a: number; h: number; k: number; color?: string }[];
  placed?: XY[];
  onPlace?: (p: XY) => void;
  /** drag placed point i to p */
  onMove?: (i: number, p: XY) => void;
  drawPlacedLine?: boolean;
  /** first placed point is the vertex, the second fixes how wide it opens */
  drawPlacedParabola?: boolean;
  /** join the placed points into a shape */
  drawPlacedPolygon?: boolean;
  /** names shown next to the placed points (vertex, A′, ...) */
  placedLabels?: string[];
  disabled?: boolean;
  /** thumbnail: no numbers, thinner grid */
  small?: boolean;
}

export function CoordPlane({ min, max, points = [], lines = [], polygon, polygons = [], segments = [], parabolas = [], placed = [], onPlace, onMove, drawPlacedLine, drawPlacedParabola, drawPlacedPolygon, placedLabels, disabled, small }: PlaneProps) {
  const S = 440, pad = 18;
  const sx = (v: number) => pad + ((v - min) / (max - min)) * (S - 2 * pad);
  const sy = (v: number) => S - pad - ((v - min) / (max - min)) * (S - 2 * pad);
  const [hover, setHover] = useState<XY | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const interactive = !!onPlace && !disabled;
  const snap = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * S;
    const vy = ((e.clientY - r.top) / r.height) * S;
    const x = Math.round(min + ((vx - pad) / (S - 2 * pad)) * (max - min));
    const y = Math.round(min + ((S - pad - vy) / (S - 2 * pad)) * (max - min));
    return { x: Math.max(min, Math.min(max, x)), y: Math.max(min, Math.min(max, y)) };
  };
  /** index of a placed point under the pointer (within about one grid square) */
  const near = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * S, vy = ((e.clientY - r.top) / r.height) * S;
    const tol = Math.max(14, (S - 2 * pad) / (max - min) * 0.6);
    let best = -1, bd = Infinity;
    placed.forEach((p, i) => {
      const d = Math.hypot(sx(p.x) - vx, sy(p.y) - vy);
      if (d < tol && d < bd) { best = i; bd = d; }
    });
    return best;
  };
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const i = onMove ? near(e) : -1;
    if (i >= 0) {
      setDrag(i);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else onPlace!(snap(e));
  };
  const onMoveEv = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const p = snap(e);
    if (drag !== null) {
      const cur = placed[drag];
      if (cur && (cur.x !== p.x || cur.y !== p.y)) onMove!(drag, p);
    } else if (e.pointerType === 'mouse') setHover(p);
  };
  const onUp = () => setDrag(null);
  const grid = [];
  for (let v = min; v <= max; v++) {
    grid.push(<line key={'v' + v} x1={sx(v)} y1={sy(min)} x2={sx(v)} y2={sy(max)} stroke={v === 0 ? INK : 'rgba(148,163,184,0.18)'} strokeWidth={v === 0 ? 2 : 1} />);
    grid.push(<line key={'h' + v} x1={sx(min)} y1={sy(v)} x2={sx(max)} y2={sy(v)} stroke={v === 0 ? INK : 'rgba(148,163,184,0.18)'} strokeWidth={v === 0 ? 2 : 1} />);
    const every = max - min > 12 ? 2 : 1;
    if (!small && v !== 0 && v % every === 0) {
      grid.push(<text key={'tx' + v} x={sx(v)} y={sy(0) + 14} fill="rgba(226,232,240,0.6)" fontSize={10} textAnchor="middle">{v}</text>);
      grid.push(<text key={'ty' + v} x={sx(0) - 5} y={sy(v) + 3} fill="rgba(226,232,240,0.6)" fontSize={10} textAnchor="end">{v}</text>);
    }
  }
  const lineSeg = (m: number, b: number) => {
    // clip y = mx + b to the box
    const xs = [min, max];
    const pts: { x: number; y: number }[] = [];
    for (const xv of xs) {
      const yv = m * xv + b;
      if (yv >= min && yv <= max) pts.push({ x: xv, y: yv });
    }
    if (m !== 0)
      for (const yv of [min, max]) {
        const xv = (yv - b) / m;
        if (xv > min && xv < max) pts.push({ x: xv, y: yv });
      }
    return pts.length >= 2 ? pts.slice(0, 2) : null;
  };
  let placedParabola: { a: number; h: number; k: number } | null = null;
  if (drawPlacedParabola && placed.length === 2 && placed[1].x !== placed[0].x) {
    const [v, p] = placed;
    placedParabola = { a: (p.y - v.y) / (p.x - v.x) ** 2, h: v.x, k: v.y };
  }
  let placedLine: { x: number; y: number }[] | null = null;
  if (drawPlacedLine && placed.length === 2 && !(placed[0].x === placed[1].x && placed[0].y === placed[1].y)) {
    const [a, b] = placed;
    if (a.x === b.x) placedLine = [{ x: a.x, y: min }, { x: a.x, y: max }];
    else {
      const m = (b.y - a.y) / (b.x - a.x);
      placedLine = lineSeg(m, a.y - m * a.x);
    }
  }
  return (
    <svg
      className={'plane' + (interactive ? ' interactive' : '') + (small ? ' small' : '') + (drag !== null ? ' dragging' : '')}
      viewBox={`0 0 ${S} ${S}`}
      onPointerDown={onDown}
      onPointerMove={onMoveEv}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => setHover(null)}
    >
      <rect x={0} y={0} width={S} height={S} rx={16} fill="rgba(15,23,42,0.55)" />
      {grid}
      <text x={sx(max) - 4} y={sy(0) - 6} fill={INK} fontSize={13} textAnchor="end" fontStyle="italic">x</text>
      <text x={sx(0) + 6} y={sy(max) + 12} fill={INK} fontSize={13} fontStyle="italic">y</text>
      {polygons.map((pg, i) => (
        <g key={'pg' + i}>
          <polygon points={pg.pts.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill={(pg.color || '#38bdf8') + '33'} stroke={pg.color || '#38bdf8'} strokeWidth={small ? 3 : 2.5} strokeDasharray={pg.dashed ? '7 5' : undefined} />
          {!small && pg.labels?.map((l, j) => l && <text key={j} x={sx(pg.pts[j].x) + 7} y={sy(pg.pts[j].y) - 7} fill={pg.color || '#38bdf8'} fontSize={14} fontWeight={800}>{l}</text>)}
        </g>
      ))}
      {parabolas.map((pb, i) => {
        const d: string[] = [];
        const N = 160;
        let pen = false;
        for (let j = 0; j <= N; j++) {
          const x = min + ((max - min) * j) / N;
          const y = pb.a * (x - pb.h) ** 2 + pb.k;
          if (y < min || y > max) { pen = false; continue; }
          d.push(`${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`);
          pen = true;
        }
        return <path key={'pb' + i} d={d.join(' ')} fill="none" stroke={pb.color || '#38bdf8'} strokeWidth={small ? 5 : 3} strokeLinecap="round" />;
      })}
      {segments.map((sg, i) => (
        <g key={'sg' + i}>
          <line x1={sx(sg.a.x)} y1={sy(sg.a.y)} x2={sx(sg.b.x)} y2={sy(sg.b.y)} stroke={sg.color || '#38bdf8'} strokeWidth={small ? 5 : 3} strokeLinecap="round" />
          {sg.ends && [sg.a, sg.b].map((p, j) => <circle key={j} cx={sx(p.x)} cy={sy(p.y)} r={5} fill={sg.color || '#38bdf8'} />)}
        </g>
      ))}
      {polygon && <polygon points={polygon.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth={2} />}
      {lines.map((l, i) => {
        const seg = lineSeg(l.m, l.b);
        return seg && <line key={i} x1={sx(seg[0].x)} y1={sy(seg[0].y)} x2={sx(seg[1].x)} y2={sy(seg[1].y)} stroke={l.color || '#38bdf8'} strokeWidth={small ? 5 : 3} strokeLinecap="round" />;
      })}
      {placedLine && <line className="draw" x1={sx(placedLine[0].x)} y1={sy(placedLine[0].y)} x2={sx(placedLine[1].x)} y2={sy(placedLine[1].y)} stroke={ACCENT} strokeWidth={3.5} strokeLinecap="round" />}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={sx(p.x)} cy={sy(p.y)} r={small ? 15 : 6} fill={p.color || '#38bdf8'} stroke="#0f172a" strokeWidth={2} />
          {p.label && !small && <text x={sx(p.x) + 9} y={sy(p.y) - 8} fill={p.color || '#38bdf8'} fontSize={14} fontWeight={800}>{p.label}</text>}
        </g>
      ))}
      {hover && interactive && drag === null && <circle cx={sx(hover.x)} cy={sy(hover.y)} r={8} fill="rgba(250,204,21,0.35)" />}
      {placedParabola && (() => {
        const d: string[] = [];
        let pen = false;
        for (let j = 0; j <= 200; j++) {
          const x = min + ((max - min) * j) / 200;
          const y = placedParabola.a * (x - placedParabola.h) ** 2 + placedParabola.k;
          if (y < min || y > max) { pen = false; continue; }
          d.push(`${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`);
          pen = true;
        }
        return <path className="draw" d={d.join(' ')} fill="none" stroke={ACCENT} strokeWidth={3.5} strokeLinecap="round" />;
      })()}
      {drawPlacedPolygon && placed.length >= 2 && (
        <polygon points={placed.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill={placed.length >= 3 ? 'rgba(250,204,21,0.18)' : 'none'} stroke={ACCENT} strokeWidth={2.5} strokeLinejoin="round" />
      )}
      {placed.map((p, i) => (
        <g key={i} className={drag === i ? '' : 'pop'}>
          {interactive && onMove && <circle cx={sx(p.x)} cy={sy(p.y)} r={16} fill="rgba(250,204,21,0.18)" />}
          <circle cx={sx(p.x)} cy={sy(p.y)} r={drag === i ? 11 : 8} fill={ACCENT} stroke="#fff" strokeWidth={2.5} />
          <text x={sx(p.x) + 10} y={sy(p.y) + 18} fill={ACCENT} fontSize={12} fontWeight={700}>{placedLabels?.[i] ? `${placedLabels[i]} ` : ''}({p.x}, {p.y})</text>
        </g>
      ))}
    </svg>
  );
}

// ---------- Static diagrams ----------

function Label({ x, y, text, anchor = 'middle' }: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end' }) {
  // labels may contain TeX-ish expressions like (2x + 5)°; render as plain styled text
  const clean = text.replace(/\\/g, '').replace(/\{|\}/g, '');
  return (
    <text x={x} y={y} fill={ACCENT} fontSize={17} fontWeight={800} textAnchor={anchor}>
      {clean}
    </text>
  );
}

function AngleDiagram({ kind, labels }: { kind: string; labels: string[] }) {
  const W = 420, H = 230;
  if (kind === 'linear') {
    const cx = 210, cy = 170, ang = (55 * Math.PI) / 180;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram">
        <line x1={30} y1={cy} x2={390} y2={cy} stroke={INK} strokeWidth={3} />
        <line x1={cx} y1={cy} x2={cx + 150 * Math.cos(ang)} y2={cy - 150 * Math.sin(ang)} stroke={INK} strokeWidth={3} />
        <path d={`M${cx + 40},${cy} A40,40 0 0 0 ${cx + 40 * Math.cos(ang)},${cy - 40 * Math.sin(ang)}`} fill="none" stroke="#38bdf8" strokeWidth={2.5} />
        <path d={`M${cx + 30 * Math.cos(ang)},${cy - 30 * Math.sin(ang)} A30,30 0 0 0 ${cx - 30},${cy}`} fill="none" stroke="#f472b6" strokeWidth={2.5} />
        <Label x={cx + 95} y={cy - 22} text={labels[0]} anchor="start" />
        <Label x={cx - 60} y={cy - 40} text={labels[1]} anchor="end" />
      </svg>
    );
  }
  if (kind === 'vertical') {
    const cx = 210, cy = 115;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram">
        <line x1={50} y1={30} x2={370} y2={200} stroke={INK} strokeWidth={3} />
        <line x1={50} y1={200} x2={370} y2={30} stroke={INK} strokeWidth={3} />
        <Label x={cx - 70} y={cy + 6} text={labels[0]} anchor="end" />
        <Label x={cx + 70} y={cy + 6} text={labels[1]} anchor="start" />
      </svg>
    );
  }
  if (kind === 'complement') {
    const cx = 80, cy = 200, ang = (40 * Math.PI) / 180;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram">
        <line x1={cx} y1={cy} x2={380} y2={cy} stroke={INK} strokeWidth={3} />
        <line x1={cx} y1={cy} x2={cx} y2={15} stroke={INK} strokeWidth={3} />
        <rect x={cx} y={cy - 18} width={18} height={18} fill="none" stroke={INK} strokeWidth={2} />
        <line x1={cx} y1={cy} x2={cx + 260 * Math.cos(ang)} y2={cy - 260 * Math.sin(ang)} stroke={INK} strokeWidth={3} />
        <Label x={cx + 120} y={cy - 18} text={labels[0]} anchor="start" />
        <Label x={cx + 30} y={cy - 110} text={labels[1]} anchor="start" />
      </svg>
    );
  }
  if (kind === 'triangle') {
    const A = { x: 60, y: 200 }, B = { x: 360, y: 200 }, C = { x: 250, y: 40 };
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram">
        <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`} fill="rgba(56,189,248,0.12)" stroke={INK} strokeWidth={3} />
        <Label x={A.x + 48} y={A.y - 12} text={labels[0]} anchor="start" />
        <Label x={B.x - 40} y={B.y - 12} text={labels[1]} anchor="end" />
        {labels[2] && <Label x={C.x} y={C.y + 38} text={labels[2]} />}
      </svg>
    );
  }
  // parallel lines with a transversal
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="diagram">
      <line x1={20} y1={70} x2={400} y2={70} stroke={INK} strokeWidth={3} />
      <line x1={20} y1={170} x2={400} y2={170} stroke={INK} strokeWidth={3} />
      <line x1={120} y1={220} x2={300} y2={20} stroke="#38bdf8" strokeWidth={3} />
      <text x={385} y={62} fill={INK} fontSize={14}>▸</text>
      <text x={385} y={162} fill={INK} fontSize={14}>▸</text>
      <Label x={290} y={60} text={labels[0]} anchor="start" />
    </svg>
  );
}

function SolidDiagram({ kind, labels }: { kind: string; labels: Record<string, string> }) {
  const W = 300, H = 230;
  if (kind === 'prism')
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram small">
        <polygon points="40,80 200,80 200,200 40,200" fill="rgba(56,189,248,0.15)" stroke={INK} strokeWidth={2.5} />
        <polygon points="40,80 90,40 250,40 200,80" fill="rgba(56,189,248,0.3)" stroke={INK} strokeWidth={2.5} />
        <polygon points="200,80 250,40 250,160 200,200" fill="rgba(56,189,248,0.22)" stroke={INK} strokeWidth={2.5} />
        <Label x={120} y={222} text={labels.l} />
        <Label x={238} y={196} text={labels.w} anchor="start" />
        <Label x={30} y={145} text={labels.h} anchor="end" />
      </svg>
    );
  if (kind === 'sphere')
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram small">
        <circle cx={150} cy={115} r={90} fill="rgba(244,114,182,0.15)" stroke={INK} strokeWidth={2.5} />
        <ellipse cx={150} cy={115} rx={90} ry={22} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 5" />
        <line x1={150} y1={115} x2={240} y2={115} stroke={ACCENT} strokeWidth={2.5} />
        <circle cx={150} cy={115} r={3.5} fill={INK} />
        <Label x={195} y={106} text={`r = ${labels.r}`} />
      </svg>
    );
  const isCone = kind === 'cone';
  const rKey = labels.d ? 'd' : 'r';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="diagram small">
      {isCone ? (
        <>
          <path d="M150,25 L65,185 M150,25 L235,185" stroke={INK} strokeWidth={2.5} fill="none" />
          <line x1={150} y1={25} x2={150} y2={185} stroke={DIM} strokeWidth={2} strokeDasharray="6 5" />
        </>
      ) : (
        <>
          <line x1={65} y1={45} x2={65} y2={185} stroke={INK} strokeWidth={2.5} />
          <line x1={235} y1={45} x2={235} y2={185} stroke={INK} strokeWidth={2.5} />
          <ellipse cx={150} cy={45} rx={85} ry={20} fill="rgba(52,211,153,0.2)" stroke={INK} strokeWidth={2.5} />
        </>
      )}
      <ellipse cx={150} cy={185} rx={85} ry={20} fill="rgba(52,211,153,0.12)" stroke={INK} strokeWidth={2.5} />
      <line x1={rKey === 'd' ? 65 : 150} y1={185} x2={235} y2={185} stroke={ACCENT} strokeWidth={2.5} />
      <Label x={rKey === 'd' ? 150 : 192} y={176} text={`${rKey} = ${labels[rKey]}`} />
      <Label x={isCone ? 160 : 248} y={120} text={`h = ${labels.h}`} anchor="start" />
    </svg>
  );
}

function unit(a: Pt, b: Pt): Pt {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  return [dx / L, dy / L];
}

export function FigureView({ f }: { f: Figure }) {
  const els: JSX.Element[] = [];
  let k = 0;
  for (const c of f.circles ?? []) els.push(<circle key={k++} cx={c.c[0]} cy={c.c[1]} r={c.r} fill="rgba(56,189,248,0.10)" stroke={INK} strokeWidth={2.5} />);
  for (const p of f.polys ?? []) els.push(<polygon key={k++} points={p.pts.map((x) => x.join(',')).join(' ')} fill={p.fill ?? 'rgba(167,139,250,0.16)'} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />);
  for (const sg of f.segs ?? []) {
    els.push(<line key={k++} x1={sg.a[0]} y1={sg.a[1]} x2={sg.b[0]} y2={sg.b[1]} stroke={sg.accent ? ACCENT : INK} strokeWidth={sg.accent ? 3 : 2.5} strokeDasharray={sg.dashed ? '6 5' : undefined} />);
    const [ux, uy] = unit(sg.a, sg.b);
    const mx = (sg.a[0] + sg.b[0]) / 2, my = (sg.a[1] + sg.b[1]) / 2;
    for (let i = 0; i < (sg.ticks ?? 0); i++) {
      const o = (i - ((sg.ticks ?? 1) - 1) / 2) * 6;
      const cx = mx + ux * o, cy = my + uy * o;
      els.push(<line key={k++} x1={cx - uy * 8} y1={cy + ux * 8} x2={cx + uy * 8} y2={cy - ux * 8} stroke={ACCENT} strokeWidth={2.5} />);
    }
    for (let i = 0; i < (sg.arrows ?? 0); i++) {
      const o = (i - ((sg.arrows ?? 1) - 1) / 2) * 9;
      const cx = mx + ux * o, cy = my + uy * o;
      const bx = cx - ux * 8, by = cy - uy * 8;
      els.push(<polyline key={k++} points={`${bx - uy * 6},${by + ux * 6} ${cx},${cy} ${bx + uy * 6},${by - ux * 6}`} fill="none" stroke={ACCENT} strokeWidth={2.5} />);
    }
  }
  for (const an of f.angles ?? []) {
    const [px, py] = unit(an.at, an.p), [qx, qy] = unit(an.at, an.q);
    if (an.right) {
      const s = 13;
      els.push(<polyline key={k++} points={`${an.at[0] + px * s},${an.at[1] + py * s} ${an.at[0] + (px + qx) * s},${an.at[1] + (py + qy) * s} ${an.at[0] + qx * s},${an.at[1] + qy * s}`} fill="none" stroke={ACCENT} strokeWidth={2} />);
      continue;
    }
    const cross = px * qy - py * qx;
    for (let i = 0; i < (an.n ?? 1); i++) {
      const r = 20 + i * 5;
      els.push(<path key={k++} d={`M ${an.at[0] + px * r} ${an.at[1] + py * r} A ${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${an.at[0] + qx * r} ${an.at[1] + qy * r}`} fill="none" stroke={ACCENT} strokeWidth={2} />);
    }
    if (an.label) {
      const bx = px + qx, by = py + qy, L = Math.hypot(bx, by) || 1;
      els.push(<Label key={k++} x={an.at[0] + (bx / L) * 44} y={an.at[1] + (by / L) * 44 + 6} text={an.label} />);
    }
  }
  for (const d of f.dots ?? []) els.push(<circle key={k++} cx={d[0]} cy={d[1]} r={4} fill={INK} />);
  for (const l of f.labels ?? [])
    els.push(
      <text key={k++} x={l.at[0]} y={l.at[1]} fill={l.accent ? ACCENT : INK} fontSize={17} fontWeight={l.accent ? 800 : 700} textAnchor={l.anchor ?? 'middle'} dominantBaseline="middle">
        {l.text}
      </text>,
    );
  return (
    <div>
      <svg viewBox={`0 0 ${f.w} ${f.h}`} className="diagram" style={{ width: Math.min(560, f.w * 1.25), maxWidth: '100%' }}>
        {els}
      </svg>
      {f.note !== '' && <div className="muted tiny center">{f.note ?? 'Diagram not drawn to scale'}</div>}
    </div>
  );
}

export function VisualView({ v }: { v: Visual }) {
  switch (v.type) {
    case 'figure':
      return <FigureView f={v} />;
    case 'numberline':
      return <NumberLine min={v.min} max={v.max} step={new Q(v.step ?? 1)} points={v.points} ray={v.ray} />;
    case 'plane':
      return <CoordPlane min={v.min} max={v.max} points={v.points} lines={v.lines} polygon={v.polygon} polygons={[...(v.polygons ?? []), ...(v.polygon2 ? [{ pts: v.polygon2, color: '#f472b6' }] : [])]} segments={v.segments} parabolas={v.parabolas} small={v.small} />;
    case 'rightTriangle':
      return (
        <svg viewBox="0 0 320 220" className="diagram small">
          <polygon points="50,190 270,190 50,40" fill="rgba(167,139,250,0.18)" stroke={INK} strokeWidth={3} />
          <rect x={50} y={172} width={18} height={18} fill="none" stroke={INK} strokeWidth={2} />
          <Label x={38} y={120} text={v.a} anchor="end" />
          <Label x={160} y={213} text={v.b} />
          <Label x={172} y={105} text={v.c} anchor="start" />
        </svg>
      );
    case 'angles':
      return (
        <div>
          <AngleDiagram kind={v.kind} labels={v.labels} />
          <div className="muted tiny center">Diagram not drawn to scale</div>
        </div>
      );
    case 'solid':
      return <SolidDiagram kind={v.kind} labels={v.labels} />;
    case 'circle':
      return (
        <svg viewBox="0 0 260 220" className="diagram small">
          <circle cx={130} cy={110} r={90} fill="rgba(56,189,248,0.12)" stroke={INK} strokeWidth={3} />
          <circle cx={130} cy={110} r={4} fill={INK} />
          <line x1={v.kind === 'd' ? 40 : 130} y1={110} x2={220} y2={110} stroke={ACCENT} strokeWidth={3} />
          <Label x={v.kind === 'd' ? 130 : 175} y={100} text={`${v.kind} = ${v.label}`} />
        </svg>
      );
    case 'table':
      return (
        <table className="data-table">
          <thead>
            <tr>{v.headers.map((h) => <th key={h}><MathText text={`$${h}$`} /></th>)}</tr>
          </thead>
          <tbody>
            {v.rows.map((row, i) => (
              <tr key={i}>{row.map((c, j) => <td key={j}><MathText text={`$${String(c).replace(/^(-?\d+)\/(\d+)$/, '\\frac{$1}{$2}')}$`} /></td>)}</tr>
            ))}
          </tbody>
        </table>
      );
    case 'dots': {
      const counts: Record<number, number> = {};
      v.values.forEach((x) => (counts[x] = (counts[x] || 0) + 1));
      const W = 640, pad = 30;
      const x = (n: number) => pad + ((n - v.min) / (v.max - v.min)) * (W - 2 * pad);
      return (
        <svg viewBox={`0 0 ${W} 150`} className="diagram wide">
          <line x1={pad} y1={115} x2={W - pad} y2={115} stroke={INK} strokeWidth={2} />
          {Array.from({ length: v.max - v.min + 1 }, (_, i) => v.min + i).map((n) => (
            <g key={n}>
              <line x1={x(n)} y1={110} x2={x(n)} y2={120} stroke={INK} />
              {n % 2 === 0 && <text x={x(n)} y={138} fill={INK} fontSize={12} textAnchor="middle">{n}</text>}
            </g>
          ))}
          {Object.entries(counts).flatMap(([n, c]) => Array.from({ length: c }, (_, k) => <circle key={n + '-' + k} cx={x(+n)} cy={100 - k * 15} r={6} fill="#f472b6" />))}
        </svg>
      );
    }
    default:
      return null;
  }
}
