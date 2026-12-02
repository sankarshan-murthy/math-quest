# MathQuest

Adaptive middle school math practice for Lola and Dhara.

**Play:** https://sankarshan-murthy.github.io/math-quest/

## What's inside

- **Two tracks.** Math 7.2 (accelerated 7th grade: all of Grade 7, the first half of Grade 8 as stretch goals, Grade 6 review) and Math 8.2 Advanced (Graham Middle School: Grade 8 plus Algebra 1, with Grades 6 and 7 as review). Anything beyond a student's class shows up as a "Challenge zone" on the skill map but never in Quick Mix.
- **48 skills in 12 worlds**, each tagged with its Common Core standard. Every skill has 5 difficulty levels.
- **Adaptive.** The first 3 questions on a skill place the student quickly. After that, 3 right in a row moves up a level and 2 misses in a row moves down and opens a hint. Beating level 5 masters the skill. Quick Mix weights weak skills more and brings mastered skills back for spaced review. Any skill can be skipped from the Skill Map.
- **Interactive answers:** graph lines and plot points on a coordinate plane, place numbers on a number line, graph inequalities, multiple choice, and a math keypad with a live preview of what was typed.
- **Help that teaches:** progressive hints, a worked step-by-step solution for every question, and one retry with a hint before an answer counts as wrong.
- **Fun:** XP and player levels, combos, day streaks, a daily goal, 16 trophies, confetti and sound effects, and a weekly sibling leaderboard based on effort.
- **Parent view:** accuracy, time, activity over 14 days, level per skill with weak spots highlighted, and the recent mistakes with what was typed and the correct answer.

## Correctness

Nothing is written freehand. Each question comes from a code template that computes the answer with exact fractions (no floating point). The checker accepts equivalent forms (3/4 = 0.75 = 6/8, 2(x + 3) = 2x + 6) unless a question asks for a specific form (simplest fraction, factored, simplified radical, scientific notation), in which case an equal-but-unsimplified answer gets a friendly nudge, not a penalty.

`npm test` generates thousands of random questions for every skill and level and checks that:

- the stored answer is accepted when typed the way a student would;
- every piece of math in the prompt, hints, steps and choices renders;
- there are no glitches like `1x`, `+ -3`, `NaN`, duplicate choices, or points off the grid;
- an **independent re-derivation from the prompt itself** agrees: arithmetic is re-evaluated, equation solutions are substituted back in, systems are checked in both equations, quadratic solution counts match the discriminant, and factored answers expand back to the original polynomial.

GitHub Actions runs these tests before every deploy. If any test fails, the site is not updated.

## Progress and devices

Progress is saved in the browser on each device. To move to another device, open Settings, copy the progress code, and paste it under "Load progress" on the other device.

## Develop

```
npm install
npm run dev     # local server
npm test        # correctness tests (SAMPLES=2000 npm test for a deeper run)
npm run build
```
