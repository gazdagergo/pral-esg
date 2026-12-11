"""
Usage meter: how many "weighted tokens" a Claude Code session used, split by role (agent type)
and by model. One command, no setup:

    python scripts/usage.py                 # newest session anywhere under ~/.claude/projects
    python scripts/usage.py <session-id>    # a specific session (id = the .jsonl file name)
    python scripts/usage.py <id> 18:00 22:00   # only that time window (local time, today)

Weighted tokens = input + 0.1 x cache read + 2 x cache write + 5 x output (roughly what counts
against the 5-hour usage window). Last night's Finora run: 16 agent runs ~ 18M in ~3 h.

Windows note: session folders have very long paths. The script first copies the session's files
to a short folder (%TEMP%\\hk-usage) and reads them there.
"""

import collections
import datetime as dt
import glob
import json
import os
import shutil
import sys

ROOT = os.path.expanduser("~/.claude/projects")
SHORT = os.path.join(os.environ.get("TEMP", "/tmp"), "hk-usage")


def long(p):
    # \\?\ prefix lets Windows open paths over 260 characters.
    p = os.path.abspath(p)
    return "\\\\?\\" + p if os.name == "nt" and not p.startswith("\\\\?\\") else p


def find_session(sid=None):
    pattern = os.path.join(ROOT, "*", (sid or "*") + ".jsonl")
    files = glob.glob(pattern)
    if not files:
        sys.exit(f"No session found for {sid or 'any'} under {ROOT}")
    return max(files, key=os.path.getmtime)


def copy_short(jsonl):
    shutil.rmtree(SHORT, ignore_errors=True)
    os.makedirs(os.path.join(SHORT, "subagents"), exist_ok=True)
    shutil.copy(long(jsonl), os.path.join(SHORT, "main.jsonl"))
    sub = jsonl[: -len(".jsonl")] + os.sep + "subagents"
    if os.path.isdir(long(sub)):
        for name in os.listdir(long(sub)):
            shutil.copy(long(os.path.join(sub, name)), os.path.join(SHORT, "subagents", name))
    return SHORT


def eff(u):
    return (
        u.get("input_tokens", 0)
        + 0.1 * u.get("cache_read_input_tokens", 0)
        + 2 * u.get("cache_creation_input_tokens", 0)
        + 5 * u.get("output_tokens", 0)
    )


def rows(path):
    seen = {}
    for line in open(path, encoding="utf-8", errors="ignore"):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        m = d.get("message") or {}
        if d.get("type") != "assistant" or "usage" not in m:
            continue
        key = m.get("id") or id(m)
        seen[key] = {"t": d.get("timestamp", ""), "u": m["usage"], "model": m.get("model", "")}
    return list(seen.values())


def local_hm(ts):
    try:
        t = dt.datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone()
        return t.strftime("%H:%M")
    except ValueError:
        return ""


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    sid = args[0] if args and ":" not in args[0] else None
    times = [a for a in args if ":" in a]
    win = (times[0], times[1]) if len(times) == 2 else None
    inwin = (lambda t: win[0] <= local_hm(t) <= win[1]) if win else (lambda t: True)

    src = find_session(sid)
    d = copy_short(src)
    print("Session:", os.path.basename(src)[:-6], "| window:", f"{win[0]}-{win[1]}" if win else "all")

    by_role = collections.Counter()
    runs = collections.Counter()
    by_model = collections.Counter()
    detail = []
    main_rows = [r for r in rows(os.path.join(d, "main.jsonl")) if inwin(r["t"])]
    by_role["(lead session)"] = sum(eff(r["u"]) for r in main_rows)
    for r in main_rows:
        by_model[r["model"]] += eff(r["u"])

    sd = os.path.join(d, "subagents")
    for name in sorted(os.listdir(sd)):
        if not name.endswith(".jsonl"):
            continue
        meta = {}
        try:
            meta = json.load(open(os.path.join(sd, name[:-6] + ".meta.json"), encoding="utf-8"))
        except (OSError, ValueError):
            pass
        rs = [r for r in rows(os.path.join(sd, name)) if inwin(r["t"])]
        if not rs:
            continue
        tot = sum(eff(r["u"]) for r in rs)
        role = meta.get("agentType", "?")
        by_role[role] += tot
        runs[role] += 1
        for r in rs:
            by_model[r["model"]] += eff(r["u"])
        mins = ""
        if rs[0]["t"] and rs[-1]["t"]:
            a = dt.datetime.fromisoformat(rs[0]["t"].replace("Z", "+00:00"))
            b = dt.datetime.fromisoformat(rs[-1]["t"].replace("Z", "+00:00"))
            mins = f"{(b - a).total_seconds() / 60:4.0f} min"
        detail.append((tot, role, meta.get("description", name), mins, local_hm(rs[0]["t"])))

    total = sum(by_role.values()) or 1
    print(f"\nTOTAL {total / 1e6:.2f}M weighted tokens\n\nBy role:")
    for role, v in by_role.most_common():
        n = f"{runs[role]} run(s)" if runs[role] else ""
        print(f"  {v / 1e6:6.2f}M {100 * v / total:5.1f}%  {role:16} {n}")
    print("\nEach agent run (largest first):")
    for tot, role, desc, mins, start in sorted(detail, reverse=True):
        print(f"  {tot / 1e6:6.2f}M  {start}  {mins}  {role:14} {desc[:50]}")
    print("\nBy model:")
    for m, v in by_model.most_common():
        print(f"  {v / 1e6:6.2f}M  {m}")


if __name__ == "__main__":
    main()
