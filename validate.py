"""Check every question file in data/ for mistakes.

Usage:  python validate.py            (all subjects)
        python validate.py DPP        (one subject)
        python validate.py DPP 3      (one week)

Each data/<SUBJ>/weekNN.js must be:   QB.add({ ...strict JSON... });
Exit code 0 = all good, 1 = problems found.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"


def load_subjects():
    text = (DATA / "subjects.js").read_text(encoding="utf-8")
    subs = {}
    for m in re.finditer(r'code:\s*"([^"]+)".*?weeks:\s*(\d+)', text):
        subs[m.group(1)] = int(m.group(2))
    return subs


def check_q(q):
    if not isinstance(q, dict):
        return "not an object"
    if not isinstance(q.get("id"), str) or not q["id"]:
        return 'missing "id"'
    if q.get("source") not in ("course", "agent"):
        return '"source" must be "course" or "agent"'
    if not isinstance(q.get("q"), str) or not q["q"].strip():
        return 'missing "q"'
    if not isinstance(q.get("explanation"), str) or not q["explanation"].strip():
        return 'missing "explanation"'
    t = q.get("type", "mcq")
    opts = q.get("options")
    n = len(opts) if isinstance(opts, list) else 0
    ok_idx = lambda a: isinstance(a, int) and not isinstance(a, bool) and 0 <= a < n
    a = q.get("answer")
    if t == "mcq":
        if n < 2: return "mcq needs >= 2 options"
        if not ok_idx(a): return "mcq answer must be a 0-based option index"
    elif t == "msq":
        if n < 2: return "msq needs >= 2 options"
        if not isinstance(a, list) or not a or not all(ok_idx(x) for x in a):
            return "msq answer must be a list of 0-based option indexes"
        if len(set(a)) != len(a): return "msq answer has duplicates"
    elif t == "nat":
        if not isinstance(a, (int, float)) or isinstance(a, bool): return "nat answer must be a number"
        if "tolerance" in q and not isinstance(q["tolerance"], (int, float)): return "tolerance must be a number"
    else:
        return f'unknown type "{t}"'
    if "optionNotes" in q and (not isinstance(q["optionNotes"], list) or len(q["optionNotes"]) != n):
        return "optionNotes must have one entry per option"
    if t in ("mcq", "msq") and len(set(map(str, opts))) != n:
        return "duplicate option text"
    return None


def main():
    subs = load_subjects()
    want_subj = sys.argv[1] if len(sys.argv) > 1 else None
    want_week = int(sys.argv[2]) if len(sys.argv) > 2 else None
    problems, seen, rows = [], {}, []

    for code, weeks in subs.items():
        if want_subj and code != want_subj:
            continue
        for w in range(1, weeks + 1):
            if want_week and w != want_week:
                continue
            f = DATA / code / f"week{w:02d}.js"
            if not f.exists():
                continue
            rel = f.relative_to(ROOT).as_posix()
            text = f.read_text(encoding="utf-8").strip()
            text = re.sub(r"^\s*//[^\n]*\n", "", text, flags=re.M)  # allow // comment lines
            m = re.fullmatch(r"\s*QB\.add\(\s*(\{.*\})\s*\)\s*;?\s*", text, flags=re.S)
            if not m:
                problems.append(f"{rel}: file must be exactly  QB.add({{ ... }});")
                continue
            try:
                pack = json.loads(m.group(1))
            except json.JSONDecodeError as e:
                problems.append(f"{rel}: invalid JSON at line {e.lineno} col {e.colno}: {e.msg}  "
                                "(remember: double quotes, no trailing commas, backslashes in LaTeX must be doubled)")
                continue
            if pack.get("subject") != code: problems.append(f'{rel}: "subject" should be "{code}"')
            if pack.get("week") != w: problems.append(f'{rel}: "week" should be {w}')
            qs = pack.get("questions")
            if not isinstance(qs, list):
                problems.append(f'{rel}: "questions" must be a list'); continue
            c = a = 0
            for i, q in enumerate(qs, 1):
                err = check_q(q)
                qid = q.get("id") if isinstance(q, dict) else None
                if err:
                    problems.append(f"{rel} Q#{i} ({qid}): {err}"); continue
                if qid in seen:
                    problems.append(f"{rel} Q#{i}: duplicate id {qid} (also in {seen[qid]})")
                seen[qid] = rel
                if q["source"] == "course": c += 1
                else: a += 1
            rows.append((code, w, len(qs), c, a))

    print(f"{'Subject':8}{'Week':>5}{'Total':>7}{'Course':>8}{'Agent':>7}")
    for r in rows:
        print(f"{r[0]:8}{r[1]:>5}{r[2]:>7}{r[3]:>8}{r[4]:>7}")
    print(f"\n{len(seen)} questions in {len(rows)} files.")
    if problems:
        print(f"\n{len(problems)} problem(s):")
        for p in problems: print("  - " + p)
        sys.exit(1)
    print("No problems found.")


if __name__ == "__main__":
    main()
