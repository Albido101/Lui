const { ipcRenderer } = require("electron");
window.addEventListener("DOMContentLoaded", () => {
  for (const id of ["close", "open"])
    document.getElementById(id).onclick = () =>
      ipcRenderer.send("buddy:action", id);
});
