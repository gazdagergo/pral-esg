// Desktop shell for ESG Lens: serves the built app (dist/) on 127.0.0.1 only and opens it in its
// own window. Nothing leaves the machine: the app reads the files in the window, there is no
// backend. External links open in the normal browser.
const { app, BrowserWindow, Menu, shell } = require("electron");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const DIST = path.join(__dirname, "..", "dist");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".mjs": "text/javascript; charset=utf-8",
};

function serve() {
  const server = http.createServer((req, res) => {
    let rel = decodeURIComponent((req.url || "/").split("?")[0]);
    let file = path.normalize(path.join(DIST, rel));
    if (!file.startsWith(DIST)) {
      res.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    // Single-page app: unknown paths get index.html.
    if (!fs.existsSync(file)) file = path.join(DIST, "index.html");
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function start() {
  if (!fs.existsSync(path.join(DIST, "index.html"))) {
    console.error("Missing dist/: run `npm run build` first.");
    app.quit();
    return;
  }
  const server = await serve();
  const url = `http://127.0.0.1:${server.address().port}/`;
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    title: "ESG Lens",
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (target.startsWith(url)) return { action: "allow" };
    shell.openExternal(target);
    return { action: "deny" };
  });
  win.loadURL(url);
  app.on("before-quit", () => server.close());
}

Menu.setApplicationMenu(null);
app.whenReady().then(start);
app.on("window-all-closed", () => app.quit());
