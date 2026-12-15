import { Kit, Kind } from './kit';
import { TextKit } from './TextKit';
import { ChoiceKit } from './ChoiceKit';
import { IneqKit } from './IneqKit';
import { NumberLineKit, PlotPointKit, PlotLineKit, PlotParabolaKit, PlotShapeKit, IneqLineKit } from './GraphKits';

// Every answer kind must have a kit: TypeScript checks this record is complete.
const KITS: { [K in Kind]: Kit<any, any> } = {
  num: TextKit,
  expr: TextKit,
  approx: TextKit,
  pair: TextKit,
  set: TextKit,
  ineq: IneqKit,
  radical: TextKit,
  sci: TextKit,
  choice: ChoiceKit,
  numberline: NumberLineKit,
  plotPoint: PlotPointKit,
  plotLine: PlotLineKit,
  ineqLine: IneqLineKit,
  plotParabola: PlotParabolaKit,
  plotShape: PlotShapeKit,
};

/** The kit for an answer kind, loosely typed for use with any Answer. */
export function kitFor(kind: Kind): Kit<any, any> {
  return KITS[kind];
}
