const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("esgAi", {
  status: () => ipcRenderer.invoke("ai:status"),
  save: (input) => ipcRenderer.invoke("ai:save", input),
});
