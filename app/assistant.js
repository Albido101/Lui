const {
  app,
  BrowserWindow,
  ipcMain,
  Notification,
  shell,
  safeStorage,
} = require("electron");
const { join } = require("node:path");
const { Personal, draft, report, localDay } = require("./personal");
const { transcribe } = require("./offline");
const media = {
  previous: 177,
  next: 176,
  play: 179,
  volumeUp: 175,
  volumeDown: 174,
  mute: 173,
};
function mediaKey(value, key) {
  if (!Object.hasOwn(media, value)) throw Error("Unknown media command");
  key(media[value], 0, 1, 0);
  key(media[value], 0, 3, 0);
}
function install({ w, planner, show, personal, signal, active }) {
  const profile = new Personal(
    join(app.getPath("userData"), "lui-profile.json"),
    safeStorage,
  );
  const folder = join(
    app.isPackaged ? process.resourcesPath : join(__dirname, ".."),
    "offline-win",
  );
  const ready =
    process.platform === "win32" &&
    require("fs").existsSync(join(folder, "whisper-cli.exe")) &&
    require("fs").existsSync(join(folder, "ggml-base-q5_1.bin"));
  let companion, recording, ring;
  function stop() {
    recording?.abort();
    clearInterval(ring);
    ring = null;
    signal("stopAudio");
  }
  function alarm() {
    clearInterval(ring);
    let count = 0;
    const play = () => {
      shell.beep();
      if (++count >= 15) {
        clearInterval(ring);
        ring = null;
        signal("quiet");
      }
    };
    signal("ring");
    play();
    ring = setInterval(play, 2000);
  }
  function toggle() {
    if (companion) {
      companion.close();
      return;
    }
    const bounds = require("electron").screen.getPrimaryDisplay().workArea;
    companion = new BrowserWindow({
      x: bounds.x + bounds.width - 155,
      y: bounds.y + bounds.height - 180,
      width: 136,
      height: 158,
      transparent: true,
      frame: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      show: false,
      icon: join(__dirname, "../assets/icon.png"),
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        preload: join(__dirname, "buddy-preload.js"),
      },
    });
    companion.once("closed", () => {
      companion = null;
      signal("buddy");
    });
    companion.once("ready-to-show", () => companion?.showInactive());
    companion.loadFile(join(__dirname, "buddy.html"));
  }
  ipcMain.on("buddy:action", (event, op) => {
    if (
      !companion ||
      event.sender !== companion.webContents ||
      event.senderFrame !== companion.webContents.mainFrame
    )
      return;
    if (op === "close") companion.close();
    if (op === "open") show();
  });
  w.once("closed", () => {
    stop();
    companion?.destroy();
    ipcMain.removeAllListeners("buddy:action");
  });
  function overview() {
    const { name, memory, morning, history } = profile.state;
    return {
      name,
      memory,
      morning,
      count: history.length,
      ready,
      buddy: !!companion,
      ring: !!ring,
      report: report(planner.items, Date.now(), name),
    };
  }
  function morning() {
    const now = Date.now();
    if (profile.broken || !profile.morningDue(now)) return;
    try {
      profile.save({ last: localDay(now) });
      const r = overview().report;
      signal("brief");
      if (Notification.isSupported()) {
        const note = new Notification({
          title: r.greeting,
          body:
            r.open +
            " open tasks · " +
            r.reminders +
            " reminders today. " +
            r.next,
          icon: join(__dirname, "../assets/icon.png"),
        });
        note.on("click", () => {
          show();
          signal("today");
        });
        note.show();
      }
    } catch {
      signal("error");
    }
  }
  async function handle(data) {
    const { op, value } = data || {};
    try {
      if (op === "overview") return overview();
      if (op === "stop") {
        stop();
        return overview();
      }
      if (!w.isFocused()) throw Error("Focus Lui and try again.");
      if (op === "preferences") profile.preferences(value);
      else if (op === "clear") profile.save({ history: [] });
      else if (op === "history") return { history: profile.history() };
      else if (op === "companion") toggle();
      else if (op === "calendar" || op === "whatsapp")
        await shell.openExternal(draft(op, value));
      else if (
        op === "media" &&
        Object.hasOwn(media, value) &&
        process.platform === "win32"
      ) {
        if (active()) throw Error("Stop the current desktop task first.");
        const key = require("koffi")
          .load("user32.dll")
          .func(
            "void __stdcall keybd_event(uint8_t, uint8_t, uint32_t, uintptr_t)",
          );
        mediaKey(value, key);
      } else if (op === "speech") {
        if (!ready || recording || active())
          throw Error("Stop other sessions or check the offline speech files.");
        if (!(value?.pcm instanceof Uint8Array) || value.pcm.length > 960000)
          throw Error("Invalid recording.");
        const controller = (recording = new AbortController());
        try {
          const text = await transcribe(
            folder,
            Buffer.from(value.pcm),
            value.language,
            controller.signal,
          );
          if (controller.signal.aborted || w.isDestroyed() || !w.isFocused())
            return { error: "Voice command cancelled." };
          const result = personal(text);
          if (typeof result === "string") return { error: result, text };
          return { text, saved: result === true };
        } finally {
          recording = null;
        }
      } else throw Error("Unavailable action.");
      return overview();
    } catch (e) {
      return { error: e.message };
    }
  }
  return {
    handle,
    stop,
    alarm,
    morning,
    context(input) {
      try {
        return profile.context(input);
      } catch {
        return "";
      }
    },
    remember(input, reply) {
      try {
        profile.remember(input, reply);
      } catch {
        signal("error");
      }
    },
  };
}
module.exports = { install, mediaKey };
