// Autopilot gate (Stop hook). Keeps the lead session working through docs/TASKS.md instead of
// stopping to wait for a human. Ideas from Anthropic's long-running-agent harness and Nightshift.
//
// Off unless the file .hk/autopilot exists (the lead creates it when Zsombor says "robotpilóta be").
// docs/TASKS.md marks:  [ ] to do   [~] running in a background agent   [x] done   [-] cut
// It blocks a stop only while a "[ ]" item is left: work the lead could start now. If only "[~]"
// items remain, it lets the lead stop, because the app wakes it when an agent finishes (blocking
// then would make it busy-wait and burn the usage budget).
// It lets the stop through, and turns itself off, when:
//   - Zsombor's last message says állj / stop / szünet;
//   - three blocks in a row changed nothing (same TASKS.md and same git HEAD): stuck, so it writes
//     a line to docs/PARKOLO.md instead of looping.
import {
  existsSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  rmSync,
  mkdirSync,
} from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";

const MAX_IDLE_BLOCKS = 3;

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {}
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const flag = join(root, ".hk", "autopilot");
const stateFile = join(root, ".hk", "gate.json");
const tasksFile = join(root, "docs", "TASKS.md");
const parking = join(root, "docs", "PARKOLO.md");

const allow = () => process.exit(0);
const off = (why) => {
  rmSync(flag, { force: true });
  rmSync(stateFile, { force: true });
  if (why) {
    const t = new Date().toTimeString().slice(0, 5);
    appendFileSync(parking, `\n- ${t} Robotpilóta leállt: ${why}\n`);
  }
  allow();
};

if (!existsSync(flag) || !existsSync(tasksFile)) allow();

// Human said stop?
function lastHumanText() {
  try {
    const lines = readFileSync(input.transcript_path, "utf8").trim().split("\n").reverse();
    for (const line of lines) {
      const d = JSON.parse(line);
      // Skip what a human did not type: hook feedback (our own "Stop hook feedback: Robotpilóta…"
      // starts with "Stop"!), session messages and system reminders.
      if (d.type !== "user" || d.isMeta) continue;
      const c = d.message?.content;
      const raw =
        typeof c === "string"
          ? c
          : Array.isArray(c)
            ? c
                .filter((p) => p.type === "text")
                .map((p) => p.text)
                .join(" ")
            : "";
      const text = raw.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "").trim();
      if (text && !text.startsWith("Stop hook feedback")) return text;
    }
  } catch {}
  return "";
}
// Only a message that starts with the word, or says "robotpilóta ki" anywhere, counts: a long
// brief that merely mentions "Stop hook" must not switch it off.
const said = lastHumanText().trim().toLowerCase();
if (
  /^(állj|allj|stop|szünet|szunet)([^\p{L}]|$)/u.test(said) ||
  /robotpil[óo]ta ki([^\p{L}]|$)/u.test(said)
)
  off("");

const tasks = readFileSync(tasksFile, "utf8");
const open = tasks.split("\n").filter((l) => /^\s*- \[ \]/.test(l));
if (open.length === 0) allow();

let head = "";
try {
  head = execSync("git rev-parse HEAD", { cwd: root, stdio: ["ignore", "pipe", "ignore"] })
    .toString()
    .trim();
} catch {}
const fingerprint = createHash("sha1").update(tasks).update(head).digest("hex");
let state = { fingerprint: "", idle: 0 };
try {
  state = JSON.parse(readFileSync(stateFile, "utf8"));
} catch {}
state.idle = state.fingerprint === fingerprint ? state.idle + 1 : 0;
state.fingerprint = fingerprint;
if (state.idle >= MAX_IDLE_BLOCKS) {
  off(
    `${MAX_IDLE_BLOCKS} körön át nem haladt (nyitott: ${open[0].replace(/^\s*- \[ \]\s*/, "")}).`,
  );
}
mkdirSync(join(root, ".hk"), { recursive: true });
writeFileSync(stateFile, JSON.stringify(state));

const reason =
  `Robotpilóta: a docs/TASKS.md-ben még ${open.length} el nem kezdett feladat van. ` +
  `Következő: ${open[0].replace(/^\s*- \[ \]\s*/, "")}. Indítsd el (CLAUDE.md szerint), jelöld [~]-ra, ` +
  `a kész feladatot [x]-re. Nem blokkoló kérdésnél válassz alapértelmezést, írd a docs/PARKOLO.md-be, és menj tovább. ` +
  `Ha valóban nem lehet folytatni, jelöld a feladatot [-]-ra, és írd az okát a PARKOLO.md-be.`;
process.stdout.write(JSON.stringify({ decision: "block", reason }));
