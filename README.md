# BITS-DSAI-QB

A simple quiz bank for four BITS DSAI courses: DPP, FE, SMI and DVS.

**Live site:** https://saikiadeepalt.github.io/BITS-DSAI-QB/

- Pick a subject, then a week; answer questions in a list or one by one.
- Every question shows right/wrong and an explanation, and is tagged **course** (from the official quizzes) or **agent** (AI-written).
- Progress, starred questions and weak topics are saved in your browser; use *Back up / Restore* on the home page to move them between devices.

## Adding questions

See [QUESTION_GUIDE.md](QUESTION_GUIDE.md). Questions live in `data/<SUBJECT>/weekNN.js`. Check them with `python validate.py`.

## Run locally

`python serve.py`, then open the printed address.
