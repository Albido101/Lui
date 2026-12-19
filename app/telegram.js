const fs = require("node:fs");
const { randomBytes } = require("node:crypto");
const { parse } = require("./planner");
function telegram({ file, vault, add, request = fetch }) {
  let saved,
    problem = "",
    session,
    code,
    expires,
    connecting = false;
  function read() {
    try {
      if (
        !vault.isEncryptionAvailable() ||
        vault.getSelectedStorageBackend?.() === "basic_text"
      )
        throw Error();
      return JSON.parse(vault.decryptString(fs.readFileSync(file)));
    } catch {
      problem =
        "Could not unlock the local bot settings. Reconnect or disconnect.";
      return null;
    }
  }
  if (fs.existsSync(file)) saved = read();
  function store(data) {
    if (
      !vault.isEncryptionAvailable() ||
      vault.getSelectedStorageBackend?.() === "basic_text"
    )
      throw Error();
    const tmp = file + "." + randomBytes(8).toString("hex");
    try {
      fs.writeFileSync(tmp, vault.encryptString(JSON.stringify(data)), {
        mode: 0o600,
        flag: "wx",
      });
      fs.renameSync(tmp, file);
      saved = data;
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }
  async function api(token, method, body, signal) {
    const response = await request(
      "https://api.telegram.org/bot" + token + "/" + method,
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.any([signal, AbortSignal.timeout(22000)]),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    if (!response.ok) throw Error();
    const data = await response.json();
    signal.throwIfAborted();
    if (!data.ok) throw Error();
    return data.result;
  }
  function stop() {
    session?.abort();
    session = null;
    code = null;
    connecting = false;
  }
  function status() {
    return {
      problem,
      name: saved?.name,
      paired: !!saved?.owner,
      code: code && Date.now() < expires ? code : null,
      active: !!session,
    };
  }
  async function poll(s) {
    const { signal } = s;
    while (!signal.aborted) {
      try {
        if (!saved.owner && Date.now() >= expires) {
          stop();
          problem = "Pairing expired. Select Pair again.";
          return;
        }
        const updates = await api(
          saved.token,
          "getUpdates",
          { offset: saved.offset, timeout: 12, allowed_updates: ["message"] },
          signal,
        );
        signal.throwIfAborted();
        problem = "";
        for (const u of updates) {
          signal.throwIfAborted();
          if (!Number.isSafeInteger(u.update_id) || u.update_id < saved.offset)
            continue;
          const m = u.message;
          const privateChat =
            m?.chat?.type === "private" &&
            Number.isSafeInteger(m.chat.id) &&
            m.chat.id === m.from?.id &&
            !m.from.is_bot &&
            !m.forward_origin;
          const text = typeof m?.text === "string" ? m.text.trim() : "";
          const pair =
            privateChat &&
            !saved.owner &&
            code &&
            Date.now() < expires &&
            text === "/start " + code;
          const owner = pair ? m.chat.id : saved.owner;
          store({ ...saved, owner, offset: u.update_id + 1 });
          if (!privateChat || owner !== m.chat.id || !text) continue;
          let reply =
            "Use /status, /task Buy milk or /remind in 10 minutes to drink water.";
          if (pair) {
            code = null;
            reply = "Lui paired. " + reply;
          } else if (text === "/status")
            reply = "Lui is running on your laptop.";
          else if (/^\/(task|remind) /i.test(text)) {
            const item =
              text.length <= 300 &&
              parse(text.slice(1).replace(/^remind /i, "remind me "));
            reply =
              "Could not save. Try /task Buy milk or /remind in 10 minutes to drink water.";
            if (
              item &&
              ["task", "reminder"].includes(item.kind) &&
              !item.error &&
              !item.alarm &&
              !item.repeat
            ) {
              try {
                add(item);
                reply = "Saved in Lui Planner.";
              } catch {
                reply = "Planner could not save this item.";
              }
            }
          }
          await api(
            saved.token,
            "sendMessage",
            { chat_id: owner, text: reply },
            signal,
          );
        }
      } catch {
        if (signal.aborted) return;
        problem =
          "Telegram unavailable. Check the token, network and other bot connections. Retrying.";
        await new Promise((r) => {
          const timer = setTimeout(r, 8000);
          timer.unref();
        });
      }
    }
  }
  function start() {
    if (!saved.owner) {
      code = randomBytes(8).toString("hex");
      expires = Date.now() + 300000;
    }
    session = new AbortController();
    void poll(session);
  }
  if (saved?.owner) start();
  async function handle(op, token) {
    if (op === "status") return status();
    if (op === "disconnect") {
      stop();
      try {
        fs.rmSync(file, { force: true });
        saved = null;
        problem = "";
      } catch {
        problem = "Could not remove saved settings.";
      }
      return status();
    }
    if (connecting) return status();
    if (op === "pair" && saved && !saved.owner) {
      stop();
      start();
      return status();
    }
    if (
      op !== "connect" ||
      typeof token !== "string" ||
      !/^\d{5,15}:[A-Za-z0-9_-]{30,80}$/.test(token)
    )
      return { ...status(), problem: "Enter a valid bot token." };
    stop();
    connecting = true;
    const s = (session = new AbortController());
    try {
      const bot = await api(token, "getMe", {}, s.signal);
      if (!bot.is_bot || !bot.username || !/bot$/i.test(bot.username))
        throw Error();
      const hook = await api(token, "getWebhookInfo", {}, s.signal);
      s.signal.throwIfAborted();
      if (hook.url) {
        problem = "This bot has a webhook. It was left unchanged.";
        stop();
        return status();
      }
      store({ token, name: bot.username, owner: null, offset: 0 });
      problem = "";
      connecting = false;
      start();
    } catch {
      if (!s.signal.aborted) {
        stop();
        problem = "Check the bot token, connection and OS encryption.";
      }
    }
    return status();
  }
  return { handle, stop };
}
module.exports = { telegram };
