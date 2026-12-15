# Math Quest levels and the MVWSD middle school math pathways

Math Quest lets each student pick their Mountain View Whisman School District (MVWSD) math class. Each class sets which skills are **Class** (most of Quick Mix), **Stretch**, and **Review**. Everything else is in the Challenge zone, which students can still open from the Skill Map or add to their worlds.

Researched December 2026. Please check it against the district's current pacing guides; corrections are easy to make in `src/skills/index.ts` (`TRACKS`).

## What the district says

- MVWSD teaches the California (Common Core) standards with **Eureka Math** in grades K-8, and offers grade-level, accelerated (.1) and advanced (.2) pathways. ([MVWSD Math page][mvwsd-math], [Board report, Feb 2024][board-2024])
- **Math 6.1**: "accelerated", and students who stay on the .1 pathway "will complete Algebra I by the end of 8th grade". It uses the six Grade 6 Eureka modules plus some Grade 7 content. ([2026-27 incoming 6th grade placement][place6], [Crittenden incoming 6th grade night, Jan 2024][crittenden])
- **Math 6.2**: "5 years of math in 3 years", completing Geometry by the end of 8th grade. It uses the six Grade 6 and six Grade 7 Eureka modules. ([placement][place6], [info night][crittenden])
- **Math 7 (7.0)**: all of the 7th grade standards; leads to Math 8, then Algebra in 9th grade. ([Ms. Mogin, MVWSD, Math 7.0][mogin70], [2026-27 incoming 7th/8th grade placement][place78])
- **Math 7.1**: all of the 7th grade standards and half of the 8th grade standards (Eureka Grade 8 Modules 2 and 3); leads to 8.1 and Algebra 1 by the end of 8th grade. ([Math 7.1][mogin71], [place78])
- **Math 7.2**: all of the 8th grade standards and half of Algebra 1 (Eureka Algebra I Modules 1 to 3). ([Math 7.2][mogin72])
- **Math 8 (8.0)**: leads to Algebra 1 in 9th grade. **Math 8.1**: leads to Geometry in 9th grade. **Math 8.2**: leads to Algebra 2 in 9th grade; summer prep is Grade 8 Modules 2, 3, 4, 5 and 7 and Algebra I Modules 1 and 3. ([placement][place78])
- The 8.2 pathway is meant to line up with honors placement for Geometry and Algebra and put students on track for AP Calculus BC by 11th grade. ([One math period rationale, 2021-22][oneperiod])

## How Math Quest maps each class

Eureka module contents used for the split: Grade 7 Module 1 is ratios and proportional relationships (including scale drawings), Module 2 rational numbers, Module 4 percent. Grade 8 Module 2 is congruence (transformations, angle facts), Module 3 similarity (including the Pythagorean theorem). Algebra I Module 1 is expressions, polynomials, equations and inequalities; Module 3 linear and exponential functions and sequences; Module 4 quadratics.

Some of these are inferences from the sources above, not stated outright by the district:

- 8.0 is all of Grade 8 (it is the course after Math 7 and before Algebra 1 in 9th grade).
- 8.1 is the rest of Grade 8 (Modules 1, 4 to 7) plus Algebra 1, since 7.1 covered Modules 2 and 3 and 8.1 leads to Geometry.
- 8.2 is the end of Algebra 1 (quadratics and modeling) plus Geometry, since 7.2 covered Algebra I Modules 1 to 3 and 8.2 leads to Algebra 2. Grade 8 stays in its Class group because the district's 8.2 prep includes Grade 8 modules.
- Above & Beyond (not a district course) is high school math: Algebra 1, Geometry, Algebra 2 / pre-calculus and trigonometry.

Known gaps: Above & Beyond has only six Algebra 2, pre-calculus and trig skills so far, and there are no statistics skills beyond Grade 7.

## Skills in each class

### Math 6.1: Accelerated 6th grade

All of 6th grade math, with a first look at 7th grade ratios and rational numbers. Leads to 7.1, and to Algebra 1 by the end of 8th grade.

| Group | Skills (standard) |
|---|---|
| Class (15) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c) |
| Stretch (5) | Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Scale Drawings (7.G.A.1) |

### Math 6.2: Advanced 6th grade

All of 6th and 7th grade math in one year. Leads to 7.2, and to Geometry by the end of 8th grade.

| Group | Skills (standard) |
|---|---|
| Class (30) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c); Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3) |

### Math 7: 7th grade

All of 7th grade math, with 6th grade review. Leads to Math 8, then Algebra 1 in 9th grade.

| Group | Skills (standard) |
|---|---|
| Class (15) | Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3) |
| Review (15) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c) |

### Math 7.1: Accelerated 7th grade

All of 7th grade plus half of 8th grade: transformations, angle facts and the Pythagorean theorem. Leads to 8.1, and to Algebra 1 by the end of 8th grade.

| Group | Skills (standard) |
|---|---|
| Class (18) | Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3); Transformations (8.G.A.1-4); Angles in Triangles & Parallel Lines (8.G.A.5); Pythagorean Theorem (8.G.B.6-8) |
| Review (15) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c) |

### Math 7.2: Advanced 7th grade

All of 8th grade plus the first half of Algebra 1: polynomials, equations, and linear and exponential functions. Leads to 8.2, and to Algebra 2 in 9th grade.

| Group | Skills (standard) |
|---|---|
| Class (20) | Integer Exponents (8.EE.A.1); Scientific Notation (8.EE.A.3, 8.EE.A.4); Square Roots & Cube Roots (8.EE.A.2, 8.NS.A.2); Rational vs. Irrational Numbers (8.NS.A.1); Multi-Step Equations (8.EE.C.7); Slope (8.EE.B.5, 8.EE.B.6); Graphing Lines (8.F.A.3, 8.EE.B.6); Writing Linear Equations (8.F.B.4); Functions (8.F.A.1, 8.F.A.2); Systems of Equations (8.EE.C.8); Transformations (8.G.A.1-4); Angles in Triangles & Parallel Lines (8.G.A.5); Pythagorean Theorem (8.G.B.6-8); Volume: Cylinders, Cones & Spheres (8.G.C.9); Adding & Subtracting Polynomials (A-APR.A.1); Multiplying Polynomials (A-APR.A.1); Exponential Functions (F-LE.A.1-2, F-IF.C.8b); Arithmetic & Geometric Sequences (F-BF.A.2, F-LE.A.2); Literal Equations (Solve for a Variable) (A-CED.A.4); Linear Word Problems (A-CED.A.1, F-LE.A.2) |
| Review (30) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c); Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3) |

### Math 8: 8th grade

All of 8th grade math, with 7th grade review. Leads to Algebra 1 in 9th grade.

| Group | Skills (standard) |
|---|---|
| Class (14) | Integer Exponents (8.EE.A.1); Scientific Notation (8.EE.A.3, 8.EE.A.4); Square Roots & Cube Roots (8.EE.A.2, 8.NS.A.2); Rational vs. Irrational Numbers (8.NS.A.1); Multi-Step Equations (8.EE.C.7); Slope (8.EE.B.5, 8.EE.B.6); Graphing Lines (8.F.A.3, 8.EE.B.6); Writing Linear Equations (8.F.B.4); Functions (8.F.A.1, 8.F.A.2); Systems of Equations (8.EE.C.8); Transformations (8.G.A.1-4); Angles in Triangles & Parallel Lines (8.G.A.5); Pythagorean Theorem (8.G.B.6-8); Volume: Cylinders, Cones & Spheres (8.G.C.9) |
| Review (30) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c); Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3) |

### Math 8.1: Accelerated 8th grade (Algebra 1)

The rest of 8th grade (exponents, roots, linear equations and functions, volume) and all of Algebra 1. Leads to Geometry in 9th grade.

| Group | Skills (standard) |
|---|---|
| Class (25) | Integer Exponents (8.EE.A.1); Scientific Notation (8.EE.A.3, 8.EE.A.4); Square Roots & Cube Roots (8.EE.A.2, 8.NS.A.2); Rational vs. Irrational Numbers (8.NS.A.1); Multi-Step Equations (8.EE.C.7); Slope (8.EE.B.5, 8.EE.B.6); Graphing Lines (8.F.A.3, 8.EE.B.6); Writing Linear Equations (8.F.B.4); Functions (8.F.A.1, 8.F.A.2); Systems of Equations (8.EE.C.8); Volume: Cylinders, Cones & Spheres (8.G.C.9); Adding & Subtracting Polynomials (A-APR.A.1); Multiplying Polynomials (A-APR.A.1); Factoring: Greatest Common Factor (A-SSE.A.2); Factoring Trinomials (A-SSE.A.2); Factoring Special Products (A-SSE.A.2); Solving Quadratics (A-REI.B.4); The Quadratic Formula (A-REI.B.4b); Graphs of Quadratics: Vertex & Axis (F-IF.C.7a, F-IF.C.8a); Simplifying Radicals (N-RN.A.2); Exponential Functions (F-LE.A.1-2, F-IF.C.8b); Arithmetic & Geometric Sequences (F-BF.A.2, F-LE.A.2); Literal Equations (Solve for a Variable) (A-CED.A.4); Absolute Value Equations (A-REI.B.3, A-CED.A.1); Linear Word Problems (A-CED.A.1, F-LE.A.2) |
| Review (33) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c); Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3); Transformations (8.G.A.1-4); Angles in Triangles & Parallel Lines (8.G.A.5); Pythagorean Theorem (8.G.B.6-8) |

### Math 8.2: Advanced 8th grade (Algebra 1 and Geometry)

Finishes Algebra 1 (quadratics and modeling) and covers Geometry: congruence, similarity and trig, 3-D shapes, coordinates and circles. The unit circle is a stretch goal. Leads to Algebra 2 in 9th grade, on track for AP Calculus BC in 11th.

| Group | Skills (standard) |
|---|---|
| Class (45) | Integer Exponents (8.EE.A.1); Scientific Notation (8.EE.A.3, 8.EE.A.4); Square Roots & Cube Roots (8.EE.A.2, 8.NS.A.2); Rational vs. Irrational Numbers (8.NS.A.1); Multi-Step Equations (8.EE.C.7); Slope (8.EE.B.5, 8.EE.B.6); Graphing Lines (8.F.A.3, 8.EE.B.6); Writing Linear Equations (8.F.B.4); Functions (8.F.A.1, 8.F.A.2); Systems of Equations (8.EE.C.8); Transformations (8.G.A.1-4); Angles in Triangles & Parallel Lines (8.G.A.5); Pythagorean Theorem (8.G.B.6-8); Volume: Cylinders, Cones & Spheres (8.G.C.9); Adding & Subtracting Polynomials (A-APR.A.1); Multiplying Polynomials (A-APR.A.1); Factoring: Greatest Common Factor (A-SSE.A.2); Factoring Trinomials (A-SSE.A.2); Factoring Special Products (A-SSE.A.2); Solving Quadratics (A-REI.B.4); The Quadratic Formula (A-REI.B.4b); Graphs of Quadratics: Vertex & Axis (F-IF.C.7a, F-IF.C.8a); Simplifying Radicals (N-RN.A.2); Exponential Functions (F-LE.A.1-2, F-IF.C.8b); Arithmetic & Geometric Sequences (F-BF.A.2, F-LE.A.2); Literal Equations (Solve for a Variable) (A-CED.A.4); Absolute Value Equations (A-REI.B.3, A-CED.A.1); Linear Word Problems (A-CED.A.1, F-LE.A.2); Triangle Congruence (SSS, SAS, ASA, AAS, HL) (G-CO.B.7-8, G-SRT.B.5); Proofs: Statements & Reasons (G-CO.C.9-10); Geometric Constructions (G-CO.D.12-13, G-C.A.3); Dilations (G-SRT.A.1-2); Similar Triangles: AA, SAS~, SSS~ & Side Splitter (G-SRT.B.4-5); Cross-Sections, Spinning Shapes & Scaling Volume (G-GMD.A.1, G-GMD.B.4); Coordinate Geometry: Slopes, Partitions & Proofs (G-GPE.B.4-6); Dividing a Segment (Midpoints & Ratios) (G-GPE.B.6); Circles: Inscribed Angles, Tangents & Equations (G-C.A.2-3, G-GPE.A.1); Midpoint & Distance (G-GPE.B.4-7); Angles in Polygons (G-CO.C.11, 7.G.B.5); Similar Figures (G-SRT.B.5); Special Right Triangles (G-SRT.C.6); Arcs, Sectors & Circle Equations (G-C.B.5, G-GPE.A.1); Surface Area & Volume (Solids) (G-GMD.A.3); Trig Ratios (SOH-CAH-TOA) (G-SRT.C.6); Solving Right Triangles (G-SRT.C.8) |
| Stretch (1) | Radians & the Unit Circle (F-TF.A.1-3) |
| Review (30) | Unit Rates (6.RP.A.2, 6.RP.A.3); Dividing Fractions (6.NS.A.1); GCF & LCM (6.NS.B.4); Order of Operations & Exponents (6.EE.A.1); Evaluating Expressions (6.EE.A.2c); Ratios & Ratio Tables (6.RP.A.1, 6.RP.A.3a); Percent of a Number (6.RP.A.3c); Decimal Operations (6.NS.B.3); Integers & Absolute Value (6.NS.C.5, 6.NS.C.6a, 6.NS.C.7); The Coordinate Plane (6.NS.C.6b-c, 6.NS.C.8); Writing & Equivalent Expressions (6.EE.A.2a-b, 6.EE.A.3, 6.EE.A.4); One-Step Equations & Inequalities (6.EE.B.5, 6.EE.B.7, 6.EE.B.8); Area of Triangles & Polygons (6.G.A.1, 6.G.A.3); Volume & Surface Area of Prisms (6.G.A.2, 6.G.A.4); Statistics: Mean, Median & IQR (6.SP.A.1, 6.SP.B.5c); Adding & Subtracting Integers and Rationals (7.NS.A.1); Multiplying & Dividing Rationals (7.NS.A.2); Rationals on the Number Line (6.NS.C.6, 7.NS.A.1); Proportional Relationships (7.RP.A.2); Percents: Tax, Tip, Discount & Change (7.RP.A.3); Simple Interest (7.RP.A.3); Scale Drawings (7.G.A.1); Simplifying Expressions (7.EE.A.1); Two-Step Equations (7.EE.B.4a); Two-Step Inequalities (7.EE.B.4b); Angle Relationships (7.G.B.5); Circles: Area & Circumference (7.G.B.4); Area, Surface Area & Volume (7.G.B.6); Probability (7.SP.C.5-8); Mean, Median, Range & MAD (6.SP.B.5, 7.SP.B.3) |

### Above & Beyond: High school math

Algebra 1, Geometry, Algebra 2, trigonometry and pre-calculus, with 8th grade review. For students who have finished middle school math, or want to go further.

| Group | Skills (standard) |
|---|---|
| Class (37) | Adding & Subtracting Polynomials (A-APR.A.1); Multiplying Polynomials (A-APR.A.1); Factoring: Greatest Common Factor (A-SSE.A.2); Factoring Trinomials (A-SSE.A.2); Factoring Special Products (A-SSE.A.2); Solving Quadratics (A-REI.B.4); The Quadratic Formula (A-REI.B.4b); Graphs of Quadratics: Vertex & Axis (F-IF.C.7a, F-IF.C.8a); Simplifying Radicals (N-RN.A.2); Exponential Functions (F-LE.A.1-2, F-IF.C.8b); Arithmetic & Geometric Sequences (F-BF.A.2, F-LE.A.2); Literal Equations (Solve for a Variable) (A-CED.A.4); Absolute Value Equations (A-REI.B.3, A-CED.A.1); Linear Word Problems (A-CED.A.1, F-LE.A.2); Triangle Congruence (SSS, SAS, ASA, AAS, HL) (G-CO.B.7-8, G-SRT.B.5); Proofs: Statements & Reasons (G-CO.C.9-10); Geometric Constructions (G-CO.D.12-13, G-C.A.3); Dilations (G-SRT.A.1-2); Similar Triangles: AA, SAS~, SSS~ & Side Splitter (G-SRT.B.4-5); Cross-Sections, Spinning Shapes & Scaling Volume (G-GMD.A.1, G-GMD.B.4); Coordinate Geometry: Slopes, Partitions & Proofs (G-GPE.B.4-6); Dividing a Segment (Midpoints & Ratios) (G-GPE.B.6); Circles: Inscribed Angles, Tangents & Equations (G-C.A.2-3, G-GPE.A.1); Midpoint & Distance (G-GPE.B.4-7); Angles in Polygons (G-CO.C.11, 7.G.B.5); Similar Figures (G-SRT.B.5); Special Right Triangles (G-SRT.C.6); Arcs, Sectors & Circle Equations (G-C.B.5, G-GPE.A.1); Surface Area & Volume (Solids) (G-GMD.A.3); Trig Ratios (SOH-CAH-TOA) (G-SRT.C.6); Solving Right Triangles (G-SRT.C.8); Radians & the Unit Circle (F-TF.A.1-3); Composition of Functions (F-BF.A.1c); Inverse Functions (F-BF.B.4a); Logarithms (F-LE.A.4, F-BF.B.5); Rational Exponents (N-RN.A.1-2); Complex Numbers (N-CN.A.1-2) |
| Review (14) | Integer Exponents (8.EE.A.1); Scientific Notation (8.EE.A.3, 8.EE.A.4); Square Roots & Cube Roots (8.EE.A.2, 8.NS.A.2); Rational vs. Irrational Numbers (8.NS.A.1); Multi-Step Equations (8.EE.C.7); Slope (8.EE.B.5, 8.EE.B.6); Graphing Lines (8.F.A.3, 8.EE.B.6); Writing Linear Equations (8.F.B.4); Functions (8.F.A.1, 8.F.A.2); Systems of Equations (8.EE.C.8); Transformations (8.G.A.1-4); Angles in Triangles & Parallel Lines (8.G.A.5); Pythagorean Theorem (8.G.B.6-8); Volume: Cylinders, Cones & Spheres (8.G.C.9) |

## Sources

[mvwsd-math]: https://www.mvwsd.org/academics/teaching_the_standards/math
[board-2024]: https://mvwsd.novusagenda.com/AgendaPublic/AttachmentViewer.ashx?AttachmentID=6307&ItemID=4554
[place6]: https://docs.google.com/document/d/e/2PACX-1vQ3OToqSvcEnRKGKVKuAeiyqLC92DEN5cSQQS9U4mOMvbRIze-s-Urb8GApBFIVwvUXtOWjhw_0NYNN/pub
[place78]: https://docs.google.com/document/d/e/2PACX-1vRdYuaLmYPiHU8ZyrX-E_QF_fuZ_7kPbqUTswcoZbE0gfBoYZGjblwTsNYHtEhpEFSePR9O-Q6DuLah/pub
[crittenden]: https://cdnsm5-ss12.sharpschool.com/UserFiles/Servers/Server_13544126/File/About/CR%20Incoming%206th%20grade%20info%20Night%20Jan%202024.pdf
[mogin70]: https://emogin.wixsite.com/msmogin/copy-of-math-7-1-1
[mogin71]: https://emogin.wixsite.com/msmogin/copy-of-math-7-1
[mogin72]: https://emogin.wixsite.com/msmogin/copy-of-math-7-1-2
[oneperiod]: https://cdnsm5-ss12.sharpschool.com/UserFiles/Servers/Server_418774/File/Academics/Teaching%20the%20Standards/Math%20Pathways%20-%20One%20Period%20Rationale%20-2021-22.pdf

- [MVWSD: Math][mvwsd-math]
- [MVWSD Board report: Middle School Math, February 8, 2024][board-2024]
- [MVWSD: 2026-27 Incoming 6th Grade Math Placement Criteria][place6]
- [MVWSD: 2026-27 Incoming 7th and 8th Grade Math Placement Criteria][place78]
- [Crittenden Middle School: Incoming 6th Grade Info Night, January 2024][crittenden]
- [Ms. Mogin (MVWSD teacher site): Math 7.0][mogin70], [Math 7.1][mogin71], [Math 7.2][mogin72]
- [MVWSD: Math Pathways, One Math Period rationale, 2021-22][oneperiod]
