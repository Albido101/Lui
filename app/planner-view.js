(() => {
  let rows = [];
  const kind = $("planKind"),
    text = $("planText"),
    time = $("planTime");
  const fmt = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  function render() {
    const list = $("planList");
    list.replaceChildren();
    $("dueDot").hidden = true;
    const query = $("planFilter").value.trim().toLowerCase();
    const visible = rows.filter((r) => r.text.toLowerCase().includes(query));
    if (!visible.length)
      list.textContent = query
        ? "No matches."
        : "Add your first note, task or reminder above.";
    const rank = (r) =>
      r.done || r.sent ? Infinity : r.due || Number.MAX_SAFE_INTEGER;
    for (const r of visible.sort((a, b) => rank(a) - rank(b))) {
      const row = document.createElement("div"),
        body = document.createElement("div"),
        label = document.createElement("small"),
        title = document.createElement("div");
      row.className = "planRow";
      label.textContent = r.due
        ? (r.sent ? "Due · " : "Reminder · ") + fmt.format(r.due)
        : r.done
          ? "Completed"
          : r.kind === "task"
            ? "Task"
            : "Note";
      if (r.alarm) label.textContent = "Alarm · " + label.textContent;
      if (r.repeat && r.repeat !== "once")
        label.textContent += " · " + r.repeat;
      title.textContent = r.text;
      if (r.done) title.style.textDecoration = "line-through";
      body.append(label, title);
      row.append(body);
      function button(name, op) {
        const b = document.createElement("button");
        b.textContent = name;
        b.onclick = async () => {
          if (op === "remove" && !confirm("Delete this item from Lui?")) return;
          b.disabled = true;
          await request(op, r.id);
          b.disabled = false;
        };
        row.append(b);
      }
      if (r.kind === "task") button(r.done ? "Undo" : "Done", "toggle");
      if (
        r.sent ||
        (r.lastDue && !r.resume && Date.now() - r.lastDue < 3600000)
      )
        button("Snooze 10 min", "snooze");
      if (r.due && !r.sent) {
        const b = document.createElement("button");
        b.textContent = "Calendar";
        b.onclick = () => window.draftEvent(r.text, r.due);
        row.append(b);
      }
      button("Delete", "remove");
      list.append(row);
    }
  }
  async function request(op, data) {
    try {
      const result = await pilot.send("planner", { op, data });
      if (!result || result.error) {
        toast(result?.error || "Planner unavailable.");
        return false;
      }
      rows = result.rows;
      render();
      return true;
    } catch {
      toast("Could not open Planner.");
      return false;
    }
  }
  pilot.planner((event) => {
    if (event === "show") {
      tab("planner");
      $("planFilter").value = "";
    }
    if (event === "due") {
      toast("You have a reminder in Planner.");
      $("dueDot").hidden = !$("planner").hidden;
    }
    if (!$("planner").hidden) request("list");
    if (event === "saved") toast("Saved to Planner");
  });
  $("planFilter").oninput = render;
  kind.onchange = () => {
    time.hidden = kind.value !== "reminder";
    time.required = !time.hidden;
    $("repeatFields").hidden = time.hidden;
  };
  $("planForm").onsubmit = async (e) => {
    e.preventDefault();
    const submit = $("planSave");
    if (submit.disabled) return;
    submit.disabled = true;
    if (
      await request("add", {
        kind: kind.value,
        text: text.value,
        due: new Date(time.value).getTime(),
        repeat: $("repeat").value,
        alarm: $("alarm").checked,
      })
    ) {
      text.value = "";
      time.value = "";
      $("planFilter").value = "";
      render();
      text.focus();
    }
    submit.disabled = false;
  };
  for (const b of all('[data-tab="planner"]'))
    b.addEventListener("click", () => request("list"));
})();
