(() => {
  const send = async (op, value) => {
    try {
      const r = await pilot.send("assistant", { op, value });
      if (!r || r.error) {
        toast(r?.error || "Assistant unavailable");
        if (r?.text) $("prompt").value = r.text;
        return;
      }
      return r;
    } catch {
      toast("Could not complete the action.");
    }
  };
  async function refresh() {
    const state = await send("overview");
    if (!state) return;
    const r = state.report;
    $("hello").textContent = r.greeting;
    $("nextItem").textContent = "Up next · " + r.next;
    $("openTasks").textContent = r.open;
    $("todayReminders").textContent = r.reminders;
    $("weekDone").textContent = r.done;
    $("owner").value = state.name;
    $("morning").value = state.morning;
    $("memory").checked = state.memory;
    $("voiceLocal").hidden = !state.ready;
    $("ringing").hidden = !state.ring;
    $("buddy").textContent = state.buddy ? "Hide companion" : "Show companion";
    $("chart").replaceChildren();
    const max = Math.max(1, ...r.days.map((x) => x.count));
    for (const d of r.days) {
      const col = document.createElement("div"),
        bar = document.createElement("i");
      bar.style.height = 3 + (d.count / max) * 52 + "px";
      col.append(String(d.count), bar, d.day);
      $("chart").append(col);
    }
    $("trend").textContent =
      r.done + " tasks completed · " + r.notes + " notes created";
    $("showHistory").textContent =
      "View saved conversations (" + state.count + ")";
  }
  async function preferences() {
    const r = await send("preferences", {
      name: $("owner").value,
      morning: $("morning").value,
      memory: $("memory").checked,
    });
    if (r) toast("Preferences saved");
    refresh();
  }
  $("memory").onchange = preferences;
  $("saveDay").onclick = preferences;
  $("showHistory").onclick = async () => {
    const list = $("memList");
    if (list.childElementCount) {
      list.replaceChildren();
      return;
    }
    const result = await send("history");
    if (!result) return;
    if (!result.history.length) toast("No saved conversations yet.");
    for (const item of result.history.reverse()) {
      const p = document.createElement("p");
      p.textContent = "You · " + item.question + "\nLui · " + item.reply;
      list.append(p);
    }
  };
  $("forget").onclick = async () => {
    if (
      confirm("Permanently clear all saved AI exchanges?") &&
      (await send("clear"))
    ) {
      $("memList").replaceChildren();
      refresh();
    }
  };
  $("buddy").onclick = async () => {
    await send("companion");
    refresh();
  };
  for (const b of all("[data-key]"))
    b.onclick = () => send("media", b.dataset.key);
  window.draftEvent = (text, due) => {
    if (
      confirm(
        "Share this title and time with Google Calendar to open a draft?\n" +
          text,
      )
    )
      return send("calendar", { text, due });
  };
  $("calendar").onclick = () =>
    window.draftEvent(
      $("draftText").value,
      new Date($("draftDate").value).getTime(),
    );
  $("whatsapp").onclick = () =>
    send("whatsapp", { text: $("draftText").value, phone: $("phone").value });
  $("ringing").onclick = () => send("stop");
  for (const b of all('[data-tab="today"]'))
    b.addEventListener("click", refresh);
  pilot.planner((event) => {
    if (event === "voiceReminder") {
      tab("home");
      if ($("voiceLocal").hidden) return toast("Install offline speech first.");
      if (!session) record.click();
    }
    if (event === "today") {
      tab("today");
      refresh();
    }
    if (event === "brief") toast("Your daily briefing is ready in My day.");
    if (event === "ring") $("ringing").hidden = false;
    if (event === "stopAudio" || event === "quiet") $("ringing").hidden = true;
    if (event === "stopAudio") cancel();
    if (event === "buddy" && !$("today").hidden) refresh();
    if (event === "error") toast("Could not save personal settings.");
  });
  const record = $("recordLocal"),
    status = $("micInfo");
  let session = null;
  function release(s) {
    clearTimeout(s.timeout);
    s.stream?.getTracks().forEach((t) => t.stop());
    s.processor?.disconnect();
    s.mic?.disconnect();
    if (s.context && s.context.state !== "closed")
      s.context.close().catch(() => {});
  }
  function cancel() {
    if (session) release(session);
    session = null;
    record.textContent = "Offline voice";
    record.disabled = false;
    status.textContent = "";
  }
  async function finish(s) {
    if (session !== s || s.processing) return;
    if (s.size < 8000) {
      cancel();
      toast(
        "No microphone signal yet. Check your input and speak for at least one second.",
      );
      return;
    }
    s.processing = true;
    release(s);
    record.disabled = true;
    status.textContent = "Recognizing locally…";
    const pcm = new Int16Array(s.size);
    let i = 0;
    for (const a of s.parts) {
      pcm.set(a, i);
      i += a.length;
    }
    const result = await send("speech", {
      language: s.language,
      pcm: new Uint8Array(pcm.buffer),
    });
    if (session !== s) return;
    session = null;
    record.disabled = false;
    record.textContent = "Offline voice";
    status.textContent = "";
    if (result && !result.saved) {
      $("prompt").value = result.text;
      toast("Review the transcript before sending.");
    }
  }
  record.onclick = async () => {
    if (session) return finish(session);
    if (current.active || current.wake !== "off")
      return toast("Stop other voice sessions first.");
    const s = (session = {
      parts: [],
      size: 0,
      activity: new VoiceActivity(),
      language: $("offlineLanguage").value,
    });
    record.disabled = true;
    status.textContent = "Opening microphone…";
    try {
      s.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true },
        video: false,
      });
      if (session !== s) return release(s);
      if (!document.hasFocus()) {
        release(s);
        cancel();
        toast("Select Lui and try again. Microphone stopped.");
        return;
      }
      s.context = new AudioContext({ sampleRate: 16000 });
      await s.context.resume();
      if (session !== s) return release(s);
      const mic = (s.mic = s.context.createMediaStreamSource(s.stream));
      s.processor = s.context.createScriptProcessor(2048, 1, 1);
      s.processor.onaudioprocess = (e) => {
        if (session !== s || s.processing) return;
        const samples = e.inputBuffer.getChannelData(0);
        const part = Int16Array.from(samples, (v) =>
          Math.max(-32768, Math.min(32767, v * 32767)),
        );
        s.parts.push(part);
        s.size += part.length;
        s.activity.push(part);
        if (s.size >= 8192)
          status.textContent = s.activity.last
            ? "Listening locally · Speech detected"
            : "Listening locally · Speak now";
        if (
          (s.activity.last && s.size - s.activity.last > 24000) ||
          s.size >= 470000
        )
          finish(s);
      };
      mic.connect(s.processor);
      s.processor.connect(s.context.destination);
      record.disabled = false;
      record.textContent = "Finish";
      status.textContent = "Starting audio…";
      s.timeout = setTimeout(() => finish(s), 29500);
    } catch (error) {
      if (session !== s) return release(s);
      cancel();
      toast(
        error.name === "NotAllowedError"
          ? "Microphone access denied. Check Windows microphone permissions."
          : error.name === "NotFoundError"
            ? "No microphone detected. Connect a microphone."
            : "Cannot open the microphone. Check your input device.",
      );
    }
  };
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cancel();
  });
  window.addEventListener("blur", () => {
    if (session?.stream) {
      cancel();
      send("stop");
      toast("Offline voice stopped because Lui lost focus.");
    }
  });
  refresh();
})();
