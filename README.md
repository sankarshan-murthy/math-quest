# MathQuest

Adaptive middle school math practice for Lola and Dhara.

**Play:** https://sankarshan-murthy.github.io/math-quest/

## What's inside

- **Every MVWSD math class.** Math 6.1, 6.2, 7, 7.1, 7.2, 8, 8.1 and 8.2 (Mountain View Whisman School District pathways), plus Above & Beyond for high school math. Each class sets which skills are core, stretch and review; see [docs/MVWSD-levels.md](docs/MVWSD-levels.md) for the mapping and its district sources. Anything beyond a student's class shows up as a "Challenge zone" on the skill map, and any world can be added to "Your worlds" from the world search on Home, which brings it into Quick Mix.
- **81 skills in 24 worlds**, each tagged with its Common Core standard. Every skill has 5 difficulty levels.
- **Adaptive.** The first 3 questions on a skill place the student quickly. After that, 3 right in a row moves up a level and 2 misses in a row moves down and opens a hint. Beating level 5 masters the skill. Quick Mix weights weak skills more and brings mastered skills back for spaced review. Any skill can be skipped from the Skill Map.
- **Interactive answers:** graph lines and plot points on a coordinate plane, place numbers on a number line, graph inequalities, multiple choice, and a math keypad with a live preview of what was typed.
- **Help that teaches:** progressive hints, a worked step-by-step solution for every question, and one retry with a hint before an answer counts as wrong.
- **Goals:** a daily goal for showing up (minutes practiced, with a goal streak) and a weekly goal for growing (skills leveled up or mastered, Monday to Sunday).
- **You vs you:** no comparisons with anyone else. Home compares this week with the same days of last week (minutes, questions, skills grown, accuracy) and shows personal bests.
- **Avatars:** build a person or an animal (cat, fox, panda, bunny, bear, puppy) with hair, eyes, outfit and extras like headphones, music notes and a ninja headband or mask. Presets include Music Ninja.
- **Fun:** XP and player levels, combos, day streaks, 21 trophies, confetti and sound effects.
- **Parent view:** accuracy, time, activity over 14 days, level per skill with weak spots highlighted, and the recent mistakes with what was typed and the correct answer.

## Correctness

Nothing is written freehand. Each question comes from a code template that computes the answer with exact fractions (no floating point). The checker accepts equivalent forms (3/4 = 0.75 = 6/8, 2(x + 3) = 2x + 6) unless a question asks for a specific form (simplest fraction, factored, simplified radical, scientific notation), in which case an equal-but-unsimplified answer gets a friendly nudge, not a penalty.

`npm test` generates thousands of random questions for every skill and level and checks that:

- the stored answer is accepted when typed the way a student would;
- every piece of math in the prompt, hints, steps and choices renders;
- there are no glitches like `1x`, `+ -3`, `NaN`, duplicate choices, or points off the grid;
- an **independent re-derivation from the prompt itself** agrees: arithmetic is re-evaluated, equation solutions are substituted back in, systems are checked in both equations, quadratic solution counts match the discriminant, and factored answers expand back to the original polynomial.

GitHub Actions runs these tests before every deploy. If any test fails, the site is not updated.

## Progress, devices and parent accounts

Progress is saved on each device. Parents add their kids in the Parent view. To share progress across devices, either sign in with Google in the Parent view (beta; see [docs/google-sign-in.md](docs/google-sign-in.md) for the Firebase setup), or create a family link. A progress code in Settings also moves one kid's progress by copy and paste.

## Develop

```
npm install
npm run dev     # local server
npm test        # correctness tests (SAMPLES=2000 npm test for a deeper run)
npm run build
```
