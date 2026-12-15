// One "kit" per answer type: how the kid enters an answer, when it counts as
// entered, what gets sent to the checker, and how it's timed and scored.
// Adding a new answer type = one new kit file + its checker in engine/check.ts.
import type { ReactElement } from 'react';
import type { Answer } from '../../engine/check';

export type Kind = Answer['kind'];
export type AnswerOf<K extends Kind> = Extract<Answer, { kind: K }>;

export interface InputProps<K extends Kind, V> {
  a: AnswerOf<K>;
  value: V;
  set: (v: V) => void;
  /** answered: show the result, no more input */
  locked: boolean;
  /** answered and missed: show the right answer on the widget */
  wrong: boolean;
  submit: () => void;
  placeholder?: string;
}

export interface Kit<K extends Kind, V> {
  /** The value before the kid has entered anything. */
  empty(): V;
  /** Has the kid entered enough to press Check? */
  has(a: AnswerOf<K>, v: V): boolean;
  /** What engine/check.ts expects for this kind. */
  toCheck(a: AnswerOf<K>, v: V): unknown;
  /** Plain text of what was entered, for the log and reports. */
  given(a: AnswerOf<K>, v: V): string;
  /** Seconds under which a first-try right answer counts as Lightning fast. */
  fast(level: number, a: AnswerOf<K>): number;
  /** Chance that a blind guess is right on this try (1 = first try). 0 for typed answers. */
  guess(a: AnswerOf<K>, attempt: number): number;
  /** How many tries before the worked solution is shown. */
  tries(a: AnswerOf<K>): number;
  Input(p: InputProps<K, V>): ReactElement;
}

/** Defaults shared by most kits. */
export const base = {
  guess: () => 0,
  tries: () => 2,
};
