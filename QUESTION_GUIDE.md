# Quiz Bank — guide for adding questions

This is the only file an agent needs to read before adding questions.

## Where questions go

One file per subject per week:

```
QuizBank/data/<SUBJECT>/weekNN.js      e.g. data/DPP/week03.js, data/SMI/week11.js
```

| Code | Subject | Weeks | Course material folder |
|------|---------|-------|------------------------|
| DPP | Data Pre-processing | 1–8 | `../DPP/Week N/` |
| FE  | Feature Engineering | 1–8 | `../FE/Week N/` |
| SMI | Statistical Modelling & Inferencing | 1–13 | `../SMI/Week N/` |
| DVS | Data Visualization & Storytelling | 1–13 | `../DVS/WeekN/` |

Each week folder has the official quizzes (`Quiz *.html`), notes (PDF) and lecture transcripts (`.vtt`). Use them as the source.

The app finds files by name; there is no index to update. **If the week file already exists, add to its `questions` list — never delete or rewrite existing questions.**

## File format

The whole file is one `QB.add(...)` call with **strict JSON** inside (double quotes, no trailing commas, no comments inside the braces):

```js
QB.add({
  "subject": "DPP",
  "week": 3,
  "title": "Missing values & outliers",
  "questions": [
    {
      "id": "DPP-W03-A001",
      "source": "agent",
      "type": "mcq",
      "topic": "Imputation",
      "difficulty": "medium",
      "q": "Which imputation keeps the mean of a column unchanged?",
      "options": ["Median imputation", "Mean imputation", "Mode imputation", "Dropping rows"],
      "answer": 1,
      "explanation": "Filling every gap with the mean adds values equal to the mean, so the mean stays the same (the variance shrinks, though).",
      "optionNotes": [
        "The median differs from the mean in skewed data, so the mean moves.",
        "Correct.",
        "The mode is generally not equal to the mean.",
        "Dropping rows changes which values are averaged."
      ]
    }
  ]
});
```

### Fields

| Field | Required | Meaning |
|-------|----------|---------|
| `id` | yes | Unique everywhere. `<SUBJ>-W<NN>-C<NNN>` for course questions, `<SUBJ>-W<NN>-A<NNN>` for agent questions. Continue numbering from the highest existing number. |
| `source` | yes | `"course"` = taken from the official course quiz/material (copy the question as given). `"agent"` = written by an agent. |
| `type` | no (default `mcq`) | `mcq` one correct option · `msq` several correct options · `nat` numerical answer typed in |
| `q` | yes | Question text. HTML allowed (`<br>`, `<b>`, `<code>`, `<pre>`, `<table>`, `<img src="data/DPP/img/x.png">`). |
| `options` | mcq/msq | List of option texts (usually 4). HTML allowed. Shown as A, B, C, D. |
| `answer` | yes | mcq: 0-based index (`0` = A). msq: list of indexes, e.g. `[0, 2]`. nat: a number. |
| `tolerance` | no | nat only: accepted ± range, e.g. `0.01`. |
| `explanation` | yes | The teaching part: why the answer is right, with the working/solution. HTML allowed. |
| `optionNotes` | no, but recommended | One short note per option saying why it is right/wrong. Must have the same length as `options`. |
| `topic` | strongly recommended | Short topic label, e.g. `"Imputation"`. The app groups questions by topic to show the student's weakest topics, so reuse the exact same topic names across a subject (check existing files first) instead of inventing near-duplicates. |
| `difficulty` | no | `easy`, `medium` or `hard`. |
| `title` (top level) | no | Week title shown in the week list. |

### Math

Use `\\( ... \\)` for inline and `\\[ ... \\]` for display math (KaTeX). Because the file is JSON, **every backslash is doubled**: `"\\( \\bar{x} = \\frac{1}{n}\\sum x_i \\)"`. Do not use `$...$`.

## Writing good questions

- Make them like a good GATE paper: test understanding, not word recall. Mix conceptual, numerical (with small worked data) and "which statement is true/false" questions.
- Distractors should be plausible mistakes a student would actually make.
- The explanation must teach: state the concept, show the calculation step by step, and point out the trap.
- Keep facts consistent with the course material for that week; don't introduce material from later weeks.
- Don't make option position predictable — spread correct answers across A–D.
- Avoid "All of the above" / "None of the above" unless it is genuinely the best test.

## Check your work (required)

From the `QuizBank` folder:

```
python validate.py DPP 3
```

Fix every reported problem until it says `No problems found.`

## Publish (the live site is GitHub Pages)

`P:\BITS\Tri 1\QuizBank` is a git repo whose `main` branch is the live site. After validation passes, commit only your own week file and push. Other agents may be pushing at the same time, so rebase first:

```
git add data/<SUBJ>/weekNN.js
git commit -m "<SUBJ> week N: add questions"
git pull --rebase
git push
```

The site updates about a minute after the push.

## Prompt template for spinning up an agent

> Read `P:\BITS\Tri 1\QuizBank\QUESTION_GUIDE.md` and follow it exactly.
> Subject: **DPP**, Week **3**. Source material: `P:\BITS\Tri 1\DPP\Week 3\`.
> 1. Add every question from the official quizzes in that folder as `"source": "course"` (with correct answers and full explanations).
> 2. Then write **40** new `"source": "agent"` questions covering all topics of the week (about 25 mcq, 8 msq, 7 nat; mixed difficulty).
> 3. Run `python validate.py DPP 3` and fix all problems.
> 4. Commit and push your week file as described in the guide's "Publish" section.
