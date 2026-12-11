// Desktop shell for ESG Lens: starts the same server as `npm start` (dist-server/index.js) on
// 127.0.0.1 with Electron's built-in Node, and opens it in its own window. The AI setting
// (provider, address, model, key) lives in %APPDATA%/ESG-Lens/.env, never in the app or the page.
const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

// A fixed port keeps the page's origin, so the browser-side storage survives restarts.
const PREFERRED_PORT = 38417;
const FIELDS = ["AI_PROVIDER", "AI_BASE_URL", "AI_MODEL", "AI_API_KEY"];
let server = null;
let port = 0;
let mainWin = null;

const envPath = () => path.join(app.getPath("appData"), "ESG-Lens", ".env");

function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trim().startsWith("#")) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return out;
}

function readEnv() {
  try {
    return parseEnv(fs.readFileSync(envPath(), "utf8"));
  } catch {
    return {};
  }
}

/** Writes the given keys (empty value = remove) and keeps every other line as it was. */
function saveEnv(changes) {
  const file = envPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let lines = [];
  try {
    lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  } catch {
    /* new file */
  }
  const names = Object.keys(changes);
  lines = lines.filter((l) => !names.some((n) => new RegExp(`^\\s*${n}\\s*=`).test(l)));
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  for (const n of names) if (changes[n]) lines.push(`${n}=${changes[n]}`);
  fs.writeFileSync(file, lines.join("\n") + "\n", { mode: 0o600 });
}

function canListen(p) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once("error", () => resolve(false));
    s.listen(p, "127.0.0.1", () => s.close(() => resolve(true)));
  });
}

async function pickPort() {
  if (await canListen(PREFERRED_PORT)) return PREFERRED_PORT;
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

function waitFor(p, tries = 100) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      const sock = net.connect(p, "127.0.0.1");
      sock.once("connect", () => {
        sock.destroy();
        resolve();
      });
      sock.once("error", () => {
        sock.destroy();
        if (n <= 0) reject(new Error("A helyi szerver nem indult el. / The local server did not start."));
        else setTimeout(() => attempt(n - 1), 150);
      });
    };
    attempt(tries);
  });
}

function stopServer() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    const s = server;
    server = null;
    s.once("exit", () => resolve());
    s.kill();
    setTimeout(resolve, 1500);
  });
}

async function startServer() {
  await stopServer();
  port = await pickPort();
  const root = app.getAppPath();
  const entry = path.join(root, "dist-server", "index.js");
  if (!fs.existsSync(entry)) throw new Error("Missing dist-server/: run `npm run build`.");
  server = spawn(process.execPath, [entry], {
    env: {
      ...process.env,
      ...readEnv(),
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      HOST: "127.0.0.1",
      PORT: String(port),
      STATIC_DIR: path.join(root, "dist"),
    },
    stdio: "ignore",
    windowsHide: true,
  });
  server.once("exit", () => {
    server = null;
  });
  await waitFor(port);
}

function openSettings() {
  const win = new BrowserWindow({
    width: 560,
    height: 600,
    parent: mainWin ?? undefined,
    modal: !!mainWin,
    autoHideMenuBar: true,
    title: "MI beállítása / AI setup",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true },
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, "settings.html"));
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Beállítások / Settings",
        submenu: [
          { label: "MI beállítása / AI setup", click: openSettings },
          { type: "separator" },
          { label: "Újratöltés / Reload", role: "reload" },
          { label: "Kilépés / Quit", role: "quit" },
        ],
      },
    ]),
  );
}

// The key itself is never sent back to the window: only whether one is saved.
ipcMain.handle("ai:status", () => {
  const env = readEnv();
  return {
    provider: env.AI_PROVIDER || "",
    baseUrl: env.AI_BASE_URL || "",
    model: env.AI_MODEL || "",
    keySet: !!(env.AI_API_KEY || env.ANTHROPIC_API_KEY),
    file: envPath(),
  };
});
ipcMain.handle("ai:save", async (_e, input) => {
  const v = (x) => String(x ?? "").trim();
  const provider = v(input?.provider).toLowerCase();
  const key = v(input?.key);
  if (!["", "anthropic", "openai", "none"].includes(provider) || /\s/.test(key))
    return { ok: false };
  const changes = { AI_PROVIDER: provider, AI_BASE_URL: v(input?.baseUrl), AI_MODEL: v(input?.model) };
  if (input?.removeKey) {
    changes.AI_API_KEY = "";
    changes.ANTHROPIC_API_KEY = "";
  } else if (key) {
    changes.AI_API_KEY = key;
    changes.ANTHROPIC_API_KEY = "";
  }
  saveEnv(changes);
  try {
    await startServer();
    if (mainWin) await mainWin.loadURL(`http://127.0.0.1:${port}/`);
  } catch {
    return { ok: false };
  }
  return { ok: true };
});

const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();
else {
  app.on("second-instance", () => {
    if (mainWin) {
      if (mainWin.isMinimized()) mainWin.restore();
      mainWin.focus();
    }
  });

  app.whenReady().then(async () => {
    buildMenu();
    mainWin = new BrowserWindow({
      width: 1280,
      height: 860,
      title: "ESG Lens",
      webPreferences: { contextIsolation: true, sandbox: true },
    });
    mainWin.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith(`http://127.0.0.1:${port}`)) return { action: "allow" };
      if (/^https?:/.test(url)) shell.openExternal(url);
      return { action: "deny" };
    });
    mainWin.webContents.on("will-navigate", (e, url) => {
      if (!url.startsWith(`http://127.0.0.1:${port}`) && !url.startsWith("data:")) {
        e.preventDefault();
        if (/^https?:/.test(url)) shell.openExternal(url);
      }
    });
    try {
      await startServer();
      await mainWin.loadURL(`http://127.0.0.1:${port}/`);
    } catch (err) {
      await mainWin.loadURL(
        "data:text/html;charset=utf-8," +
          encodeURIComponent(
            `<body style="font:16px sans-serif;padding:2rem"><h1>Nem sikerült elindítani</h1><p>${String(err.message).replace(/</g, "&lt;")}</p><p>Could not start the local server.</p>`,
          ),
      );
    }
  });
  app.on("before-quit", () => {
    if (server) server.kill();
  });
  app.on("window-all-closed", () => app.quit());
}
