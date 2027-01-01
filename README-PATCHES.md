# Applying a patch to the lesson data

The lesson files under `de/data/lessons/` are hand-written JSON, 61 files, and they are
edited by patch. A patch that half-applies is the one failure mode that survives every
count, so apply it this way.

## Apply

    git apply --check PATH.patch      # must be silent
    git apply PATH.patch

## Verify by reading, not by counting

1. **Every file the patch names must differ from HEAD afterwards.** This is the check that
   catches the trap below, and nothing else does:

        for f in $(grep '^diff --git' PATH.patch | sed 's|^diff --git a/||; s| b/.*||'); do
          w=$(git hash-object "$f"); h=$(git rev-parse "HEAD:$f")
          [ "$w" = "$h" ] && echo "NOT CHANGED: $f"
        done

   An empty result is a pass. `git status` is not a pass, and the patch's own file count is
   not a pass.

2. **The trap.** If the worktree file already holds the post-image, `git apply` has nothing
   to write and leaves the file's mtime alone; `git add` then trusts the index's cached stat
   and never re-hashes the file; `git status` reports nothing. The change is in the tree and
   not in the commit, and every count you take of the commit looks right. Touching the file
   makes git look at it again. The `git hash-object` loop above sees it without the touch.

3. **Check the strings, and take them out of the patch.** Never retype an Arabic string to
   test it: an artifact checked against a human transcription of itself is not checked.
   Extract the added lines and require each one in the file:

        python3 - <<'PY'
        import re
        txt=open('PATH.patch',encoding='utf-8').read(); cur=None
        for ln in txt.split('\n'):
            m=re.match(r'^diff --git a/(\S+) b/',ln)
            if m: cur=m.group(1)
            elif ln.startswith('+') and not ln.startswith('+++') and cur:
                key=ln[1:].strip().rstrip(',')
                print('OK ' if key in open(cur,encoding='utf-8').read() else 'MISS', cur, key[:60])
        PY

4. **Shape.** All 61 files parse; every file still round-trips through
   `json.dumps(d, ensure_ascii=False, indent=1)` byte for byte; the pair total is unchanged
   at 3,308 (2,268 `de`/`ar` pairs plus 1,040 `ex`/`exAr` pairs); key paths and per-lesson
   entry counts match HEAD.

5. **Downstream.** `python3 build/conformance.py` must report `0 mismatched rows`, and
   `python3 build/check_exam_texts.py` must still say every question reaches its text.

6. **Count from git, not from the patch:**

        git diff --name-only <base> -- de/data/lessons | wc -l

## Counts

`python3 build/check_counts.py` exits non-zero if any count on the site is printed with a
fixed Arabic noun instead of `arN()` from `core.js`. Every count changes the noun at 1, at 2
and again at 11, so a fixed noun is wrong at some value even when today's value reads right.
Digits go through `grp()`.
