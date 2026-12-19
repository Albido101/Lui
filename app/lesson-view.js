(() => {
  let draft = [],
    original = "",
    plan = [],
    at = 0,
    inspect = false,
    busy = false;
  const title = $("lessonName"),
    goal = $("goal");
  const actionNames = { click: "Click", check: "Verify", manual: "Your turn" };
  const note = (text) => {
    $("lessonNote").textContent = text;
    toast(text);
  };
  function btn(host, name, action) {
    const el = document.createElement("button");
    el.textContent = name;
    el.onclick = action;
    host.append(el);
  }
  function renderDraft() {
    $("editorTitle").textContent = original ? "Edit routine" : "New routine";
    const list = $("lessonSteps");
    list.replaceChildren();
    draft.forEach((step, i) => {
      const li = document.createElement("li");
      li.textContent = actionNames[step.kind] + " · " + step.label;
      if (i)
        btn(li, "↑", () => {
          draft.splice(i - 1, 0, ...draft.splice(i, 1));
          renderDraft();
        });
      btn(li, "Edit", () => {
        const text = prompt("Step label", step.label);
        if (text?.trim()) {
          step.label = text.trim();
          renderDraft();
        }
      });
      btn(li, "Remove", () => {
        draft.splice(i, 1);
        renderDraft();
      });
      list.append(li);
    });
  }
  function reset(name = "", steps = [], editing = "") {
    if ((draft.length || title.value) && !confirm("Replace the current draft?"))
      return;
    original = editing;
    title.value = name;
    draft = steps.map((s) => ({ ...s }));
    renderDraft();
    title.focus();
  }
  function library(rows) {
    const host = $("library");
    host.replaceChildren();
    if (!rows.length) host.textContent = "No routines yet. Teach one below.";
    for (const row of rows) {
      const line = document.createElement("div"),
        name = document.createElement("span");
      line.className = "tools";
      name.textContent = row.title + " · " + row.steps.length + " steps";
      line.append(name);
      btn(line, "Plan", () => {
        goal.value = row.title;
        call("local", row.title);
      });
      btn(line, "Edit", () => reset(row.title, row.steps, row.title));
      btn(line, "Delete", () => {
        if (confirm("Remove " + row.title + "?")) call("delete", row.title);
      });
      host.append(line);
    }
  }
  function progress() {
    $("runCard").hidden = !plan.length;
    $("runTitle").textContent =
      at === plan.length
        ? "Plan finished"
        : at + " of " + plan.length + " steps checked";
    const list = $("runSteps");
    list.replaceChildren();
    plan.forEach((s, i) => {
      const li = document.createElement("li");
      li.className = i < at ? "finished" : i === at ? "working" : "";
      li.textContent =
        (i < at ? "✓ " : "") +
        s.routine +
        " · " +
        actionNames[s.kind] +
        " · " +
        s.label;
      list.append(li);
    });
    const manual = plan[at]?.kind === "manual";
    $("runNote").textContent = inspect
      ? "The last click could not be verified. Check the target. Only continue if it succeeded."
      : manual
        ? "Complete this step yourself, then confirm here."
        : at === plan.length
          ? "All listed steps finished. Verify any downloaded file before using it."
          : "Open the target window immediately behind Lui. Check each proposed click. Esc stops the task.";
    $("verified").hidden = !(manual || inspect);
    $("autoPlan").hidden =
      $("armPlan").hidden =
      $("goPlan").hidden =
        manual || inspect || at >= plan.length;
    $("goPlan").textContent = at ? "Resume" : "Start";
    $("autoPlan").disabled =
      $("armPlan").disabled =
      $("verified").disabled =
      $("goPlan").disabled =
        busy;
  }
  function teaching(on) {
    $("teachEnd").hidden = !on;
    $("teach").hidden = on;
  }
  async function call(op, value) {
    if (busy && !["stop", "list"].includes(op)) return;
    if (op === "local" || op === "ai") {
      plan = [];
      progress();
    }
    const lock = ["auto", "arm", "run", "continue", "ai"].includes(op);
    if (lock) {
      busy = true;
      progress();
      if (op === "arm")
        $("runNote").textContent =
          "Switch to the correct window and press Ctrl + Alt + R within 45 seconds. Return here and choose Stop to cancel.";
      if (op === "ai") $("lessonNote").textContent = "Planning with Gemini…";
    }
    try {
      const r = await pilot.send("lessons", { op, value });
      if (r?.error) {
        note(r.error);
        return;
      }
      if (r?.rows) library(r.rows);
      if (r?.teaching !== undefined) teaching(r.teaching);
      if (op === "delete" || op === "save") {
        plan = [];
        progress();
      }
      if (op === "delete" && original === value) {
        draft = [];
        title.value = original = "";
        renderDraft();
      }
    } catch {
      note("Unable to open the routine library.");
    } finally {
      if (lock) {
        busy = false;
        progress();
      }
    }
  }
  pilot.lesson(({ type, value }) => {
    if (type === "capture") {
      if (draft.length < 32) draft.push(value);
      else note("32-step limit reached.");
      renderDraft();
      return;
    }
    if (type === "stopped") {
      teaching(false);
      if (busy) {
        plan = [];
        progress();
        note("Stopped. Inspect the last action before restarting.");
      }
      return;
    }
    if (type === "review" || type === "error") {
      teaching(false);
      note(value || "Review the marked buttons before saving.");
    }
    if (type === "unknown" || type === "teach") {
      tab("routines");
      plan = [];
      progress();
      goal.value = value;
      call("list");
      if (!title.value) title.value = value;
      note(
        "No automatic actions. Teach this task below or ask Gemini for a plan.",
      );
    }
    if (type === "saved") {
      goal.value = title.value;
      draft = [];
      original = title.value = "";
      renderDraft();
      note("Routine saved on this device.");
    }
    if (type === "plan") {
      call("list");
      tab("routines");
      plan = value;
      at = 0;
      inspect = false;
      progress();
      $("lessonNote").textContent = "Review the plan before starting.";
      $("routines").scrollTop = 0;
    }
    if (type === "progress" || type === "inspect") {
      at = value;
      inspect = type === "inspect";
      progress();
    }
  });
  $("teachPrompt").onclick = () => {
    tab("routines");
    call("list");
    const requested = $("prompt").value.trim();
    if (requested) {
      goal.value = requested.slice(0, 96);
      if (!title.value) title.value = goal.value;
    }
    title.focus();
  };
  $("teach").onclick = () => call("capture");
  $("teachEnd").onclick = () => call("end");
  $("newLesson").onclick = () => reset();
  $("gstExample").onclick = () =>
    reset("Download GSTR-3B", [
      {
        kind: "manual",
        label: "Open the official GST portal and sign in yourself",
      },
      {
        kind: "manual",
        label: "Choose the correct taxpayer, financial year and return period",
      },
      {
        kind: "manual",
        label: "Replace this step with the marked download button",
      },
      {
        kind: "manual",
        label:
          "Check the downloaded PDF and period. Do not file or submit anything",
      },
    ]);
  $("addStep").onclick = () => {
    if (!$("stepLabel").value.trim() || draft.length >= 32)
      return note("Use a label and up to 32 steps.");
    draft.push({
      kind: $("stepKind").value,
      label: $("stepLabel").value.trim(),
    });
    $("stepLabel").value = "";
    renderDraft();
  };
  $("saveLesson").onclick = () =>
    call("save", { title: title.value, steps: draft, original });
  $("matchPlan").onclick = () => call("local", goal.value);
  $("aiPlan").onclick = () => {
    if (
      confirm(
        "Send the goal and saved routine names to Gemini for planning? No screenshots, recorded steps or credentials are included.",
      )
    )
      call("ai", goal.value);
  };
  $("autoPlan").onclick = () => {
    if (
      confirm(
        "Run the listed Windows buttons without more prompts? Verify the target and account first. Switch to it and press Ctrl + Alt + R within 45 seconds. Esc stops replay.",
      )
    )
      call("auto");
  };
  $("armPlan").onclick = () => call("arm");
  $("goPlan").onclick = () => call("run");
  $("verified").onclick = () => call("continue");
  $("stopPlan").onclick = () => {
    plan = [];
    progress();
    call("stop");
  };
  for (const b of all('[data-tab="routines"]'))
    b.addEventListener("click", () => call("list"));
})();
