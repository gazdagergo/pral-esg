// `npm run desktop`: builds the app if dist/ is missing, then opens it in the Electron window.
// ELECTRON_RUN_AS_NODE must be removed (even an empty value means "run as Node" on Windows).
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
if (!fs.existsSync(path.join(root, "dist", "index.html")) || !fs.existsSync(path.join(root, "dist-server", "index.js"))) {
  spawnSync("npm", ["run", "build"], { stdio: "inherit", cwd: root, shell: true });
}
const electron = require("electron");
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const r = spawnSync(electron, [root], { stdio: "inherit", env });
process.exit(r.status ?? 0);
