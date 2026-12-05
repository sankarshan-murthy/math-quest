import { Answer } from '../engine/check';
import { Rng } from './util';

export type Visual =
  | { type: 'numberline'; min: number; max: number; step?: number; points?: { v: number; label?: string; open?: boolean }[]; ray?: { from: number; dir: 1 | -1; open: boolean } }
  | {
      type: 'plane';
      min: number;
      max: number;
      points?: { x: number; y: number; label?: string; color?: string }[];
      lines?: { m: number; b: number; color?: string }[];
      polygon?: { x: number; y: number }[];
      polygon2?: { x: number; y: number }[];
      polygons?: { pts: { x: number; y: number }[]; color?: string; labels?: string[]; dashed?: boolean }[];
      segments?: { a: { x: number; y: number }; b: { x: number; y: number }; color?: string; ends?: boolean }[];
      /** y = a(x - h)^2 + k */
      parabolas?: { a: number; h: number; k: number; color?: string }[];
      /** thumbnail for a picture choice: no axis numbers, bolder strokes */
      small?: boolean;
    }
  | { type: 'rightTriangle'; a: string; b: string; c: string }
  | { type: 'angles'; kind: 'linear' | 'vertical' | 'complement' | 'triangle' | 'parallel'; labels: string[] }
  | { type: 'solid'; kind: 'cylinder' | 'cone' | 'sphere' | 'prism'; labels: Record<string, string> }
  | { type: 'circle'; label: string; kind: 'r' | 'd' }
  | { type: 'table'; headers: string[]; rows: (string | number)[][] }
  | { type: 'dots'; values: number[]; min: number; max: number }
  | { type: 'spinner'; sectors: { label: string; color: string }[] }
  | Figure;

export type Pt = [number, number];

/** Things drawn on an answer graph before the kid taps (a segment to divide, a shape to move). */
export interface PlaneBg {
  points?: { x: number; y: number; label?: string; color?: string }[];
  segments?: { a: { x: number; y: number }; b: { x: number; y: number }; color?: string; ends?: boolean }[];
  polygons?: { pts: { x: number; y: number }[]; color?: string; labels?: string[]; dashed?: boolean }[];
  lines?: { m: number; b: number; color?: string }[];
}
/** A free-form geometry diagram in SVG user units (y grows downward). */
export interface Figure {
  type: 'figure';
  w: number;
  h: number;
  polys?: { pts: Pt[]; fill?: string }[];
  /** ticks: congruence tick marks; arrows: parallel arrow marks */
  segs?: { a: Pt; b: Pt; ticks?: number; arrows?: number; dashed?: boolean; accent?: boolean }[];
  /** angle marks at vertex `at` between rays toward `p` and `q` */
  angles?: { at: Pt; p: Pt; q: Pt; n?: number; right?: boolean; label?: string }[];
  circles?: { c: Pt; r: number }[];
  dots?: Pt[];
  labels?: { at: Pt; text: string; anchor?: 'start' | 'middle' | 'end'; accent?: boolean }[];
  note?: string;
}

export interface Question {
  /** Prompt with inline TeX in $...$ and display TeX in $$...$$ */
  prompt: string;
  answer: Answer;
  /** Short nudges shown one at a time. */
  hints: string[];
  /** Full worked solution, one step per line. */
  steps: string[];
  visual?: Visual;
  /** Placeholder for the text input. */
  placeholder?: string;
}

export type Grade = '6' | '7' | '8' | 'A1' | 'G' | 'T' | 'P';

export interface Skill {
  id: string;
  name: string;
  unit: string;
  grade: Grade;
  /** CCSS code(s) for the parent view */
  std: string;
  /** Generate a question at difficulty level 1..5 */
  gen: (level: number, r: Rng) => Question;
}
