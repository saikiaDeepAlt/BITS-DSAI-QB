# BITS-DSAI-QB

A simple quiz bank for four BITS DSAI courses: DPP, FE, SMI and DVS.

**Live site:** https://saikiadeepalt.github.io/BITS-DSAI-QB/

- Pick a subject, then a week; answer in a list or one question at a time (swipe or use the keyboard).
- Instant right/wrong with a full explanation; every question is tagged **course** (official quizzes) or **agent** (AI-written).
- **Daily review** with spaced repetition, plus Mistakes, Starred and personal Notes lists.
- **Mock tests**: timed, exam-style, with a question palette, flags and a topic-wise result.
- **Progress**: XP and levels, daily streak and goal, activity heatmap, badges, weakest-topics view, search.
- Works offline once opened; progress is saved in your browser (*Back up / Restore* moves it between devices).

## Adding questions

See [QUESTION_GUIDE.md](QUESTION_GUIDE.md). Questions live in `data/<SUBJECT>/weekNN.js`. Check them with `python validate.py`.

## Run locally

`python serve.py`, then open the printed address.
