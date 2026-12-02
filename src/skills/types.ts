import { Answer } from '../engine/check';
import { Rng } from './util';

export type Visual =
  | { type: 'numberline'; min: number; max: number; step?: number; points?: { v: number; label?: string; open?: boolean }[]; ray?: { from: number; dir: 1 | -1; open: boolean } }
  | { type: 'plane'; min: number; max: number; points?: { x: number; y: number; label?: string; color?: string }[]; lines?: { m: number; b: number; color?: string }[]; polygon?: { x: number; y: number }[]; polygon2?: { x: number; y: number }[] }
  | { type: 'rightTriangle'; a: string; b: string; c: string }
  | { type: 'angles'; kind: 'linear' | 'vertical' | 'complement' | 'triangle' | 'parallel'; labels: string[] }
  | { type: 'solid'; kind: 'cylinder' | 'cone' | 'sphere' | 'prism'; labels: Record<string, string> }
  | { type: 'circle'; label: string; kind: 'r' | 'd' }
  | { type: 'table'; headers: string[]; rows: (string | number)[][] }
  | { type: 'dots'; values: number[]; min: number; max: number }
  | { type: 'spinner'; sectors: { label: string; color: string }[] };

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
