(() => {
  const get = (id) => document.getElementById(id);
  let pending = false;
  async function update(op) {
    if (pending) return;
    pending = true;
    const field = get("tgToken");
    try {
      const token = op === "connect" ? field.value.trim() : undefined;
      if (op !== "status") field.value = "";
      const state = await pilot.send("telegram", { op, token });
      get("tgStatus").textContent =
        state.problem ||
        (state.code
          ? "Send /start " +
            state.code +
            " privately to @" +
            state.name +
            " within five minutes."
          : state.paired && state.active
            ? "Paired with @" + state.name
            : state.name
              ? "Disconnected. Pair again or reconnect."
              : "Waiting for a bot token.");
      get("tgPair").hidden = !state.name || state.paired || !!state.code;
      get("tgDisconnect").hidden = !state.name && !state.problem;
    } catch {
      get("tgStatus").textContent = "Focus Lui and try again.";
    } finally {
      pending = false;
    }
  }
  get("tgConnect").onclick = () => update("connect");
  get("tgPair").onclick = () => update("pair");
  get("tgDisconnect").onclick = () => update("disconnect");
  setInterval(() => {
    if (!get("models").hidden && !document.hidden) update("status");
  }, 3000);
  update("status");
})();
