# Will AI keep speeding up, or settle down?

A step-by-step explainer, for people new to the subject, of a paper by Charles Jones, Hermle, Benjamin Jones, Korinek, Tonetti and McCrory: [Recursive Self-Improvement and the Pace of AI Progress](https://www.anthropic.com/research/working-papers/2026-04/recursive-self-improvement-and-the-pace-of-ai-progress.pdf) (Anthropic Institute Working Paper 2026-04, 10 December 2026). Five of the six authors work at Anthropic, whose models the paper measures. They have not seen this page.

Live at **https://lfe.econforeverybody.com/experiments/will-ai-keep-speeding-up/**, part of the [Experiments](https://lfe.econforeverybody.com/experiments/) on Learn For Everybody.

Ashish Kulkarni asked the questions. Claude, an AI made by Anthropic, wrote the code and drafted the words.

## Two pages

- `index.html`: the explainer, in six steps. Steps 1 to 3 cover Sections 1 to 3 of the paper (step 1 also uses Section 7), step 4 covers Sections 4 and 5, and step 5 covers Sections 6 and 8. Step 6 covers what critics say, mostly from the first day.
- `full-model.html`: the model of Sections 2 and 3 with every dial showing. It leaves out Sections 4 and 5, and all of Section 6 except a freeze.

Each is one file that works offline. Open it in a browser.

## Build and test

You need Node.js and nothing else.

```sh
node build.mjs
node --test tests/*.test.js
```

The tests check the model against the paper's Tables D1 and D2, Figures 2, 6, 14 and 15, parts of Table D4 and Figure 11, and the dates in its text.

`build-lfe.mjs` makes the copy for our own site, with its menu and an email link for corrections. You will not need it.

## What is where

- `src/data.js`: the 18 scores. The paper prints no table, so we read them off the shapes in its Figure 1. They can be off by a fraction of a point.
- `src/model.js`: the fit to past scores and the projections. `src/long.js`: Sections 4 to 6, where chips do more of the research, some tasks lag, and labs freeze, cut or wait.
- `src/futures.js`: the paper's 216 futures, worked out again from its equations by `node make-futures.mjs`. Run it again if the model or the scores change.
- `src/steps.js`: the sums and sentences of the six steps. `src/notes.js`: the notes that open from underlined words. `src/tour.html`, `tour.css`, `tour.js`: the page.
- `src/page.html`, `app.js`, `words.js`: the full-model page. `src/style.css`: shared by both.

## Where we go beyond the paper

- The cost sum in step 6 is ours. `spend` in `src/steps.js` shows how it works.
- The "What if it changes in 2027?" setting on the full-model page is ours. It keeps the fit to the past and changes only the future.
- The what-if in step 2, where test scores and research help do not rise together, is ours.
- The slider in step 3 moves the paper's λ, the returns to research, and refits the past each time. The page does not name λ, because "lower returns" sounds like "slower". It puzzled Ashish, and he expected it to puzzle newcomers.

## Do better

- Ask people who do not follow AI to use the page, and fix what stops them. So far only its author and AI reviewers have tested it.
- Add Sections 4 and 5, and the rest of Section 6, to the full-model page.
- Show the uncertainty in the scores. The paper's Section 7 does this; our charts draw only its central line.
- Tie what labs spend to what they earn. The paper assumes inputs grow at fixed rates, and so do we.
- Say more about what happens if one lab brakes and the others do not. The paper does not model it.
- We could not reproduce Ramez Naam's figure of about $15 trillion a year. Find out why.

Mistakes we have already found are in [WHAT-WE-GOT-WRONG.md](WHAT-WE-GOT-WRONG.md). If you find another, open an issue.

## Licences

Code: [MIT](LICENSE), © 2026 Ashish Kulkarni. Words: [CC BY 4.0](LICENSE-TEXT.md). The paper, its figures and the posts we link to belong to their authors and are not in this repository. The 18 scores in `src/data.js` are our readings of the paper's Figure 1; the underlying data are Anthropic's.
