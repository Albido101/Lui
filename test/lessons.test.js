const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const {
  Library,
  normalize,
  capture,
  plan,
  proposal,
  step,
} = require("../app/lessons");
function location(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lui-lesson-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, "lessons.json");
}
const example = {
  title: "Download GSTR-3B",
  steps: [
    { kind: "manual", label: "Choose the correct period" },
    { kind: "check", label: "Download PDF" },
    { kind: "click", label: "Download PDF" },
  ],
};
test("a demonstrated routine survives restart and matches Hindi and Roman names", (t) => {
  const file = location(t),
    library = new Library(file);
  library.save(example);
  const saved = new Library(file);
  for (const prompt of [
    "GSTR 3B download karo",
    "Hey Lui, download GSTR-3B",
    "मुझे जीएसटीआर ३बी डाउनलोड करके दो",
    "GSTR three B download",
  ])
    assert.deepEqual(saved.match(prompt), [example]);
  for (const prompt of [
    "GSTR 1 download",
    "do not download GSTR3B",
    "download GSTR3B and submit",
  ])
    assert.equal(saved.match(prompt), null);
  assert.throws(() => saved.save({ ...example, title: "Download GSTR3B" }));
  saved.save({
    ...example,
    original: example.title,
    steps: example.steps.slice(0, 2),
  });
  assert.equal(saved.rows[0].steps.length, 2);
  saved.remove(example.title);
  assert.equal(new Library(file).rows.length, 0);
});
test("compound plans preserve order and reject partial matches and untrusted instructions", (t) => {
  const l = new Library(location(t));
  l.save(example);
  l.save({
    title: "Review PDF",
    steps: [{ kind: "manual", label: "Check the PDF" }],
  });
  const rows = l.match("download GSTR3B phir review PDF");
  assert.equal(plan(rows).length, 4);
  assert.equal(l.match("download GSTR3B then unknown"), null);
  assert.deepEqual(proposal("[1,0]", rows), rows.slice().reverse());
  assert.equal(proposal('["Click Send"]', rows)[0].steps[0].kind, "manual");
  for (const raw of ["[2]", "[0,0]", '[{"action":"click"}]', "[]"])
    assert.throws(() => proposal(raw, rows));
});
test("a hover stores only a unique safe label, never coordinates, IDs or text fields", () => {
  const b = {
    left: 100,
    top: 10,
    w: 150,
    h: 50,
    name: "Download PDF",
    role: "button",
    target: { window: "private" },
  };
  assert.deepEqual(capture([b], 110, 25), { kind: "click", label: b.name });
  for (const list of [
    [],
    [b, b],
    [b, { ...b, left: 500 }],
    [{ ...b, role: "field" }],
  ])
    assert.throws(() => capture(list, 110, 25));
  for (const label of [
    "Send",
    "File return",
    "Submit",
    "password",
    "OTP 123456",
    "user@example.com",
    "Pay",
    "Delete",
    "File GSTR-3B",
    "Upload",
  ])
    assert.throws(() => step({ kind: "click", label }));
  assert.throws(() => step({ kind: "type", label: "secret" }));
});
test("corrupted memory is preserved", (t) => {
  const file = location(t);
  fs.writeFileSync(file, "broken");
  assert.throws(() => new Library(file).save(example));
  assert.equal(fs.readFileSync(file, "utf8"), "broken");
});

test("marked click and manual checkpoint replay only after explicit review", async (t) => {
  const { EventEmitter } = require("node:events");
  const shortcuts = new Map(),
    events = [],
    sent = [];
  const dir = path.dirname(location(t));
  const stub = {
    app: { getPath: () => dir },
    shell: { beep() {} },
    screen: {
      getCursorScreenPoint: () => ({ x: 110, y: 25 }),
      getPrimaryDisplay: () => ({
        bounds: { x: 0, y: 0, width: 1000, height: 1000 },
      }),
    },
    globalShortcut: {
      register(k, fn) {
        shortcuts.set(k, fn);
        return true;
      },
      unregister(k) {
        shortcuts.delete(k);
      },
    },
  };
  const id = require.resolve("electron"),
    previous = require.cache[id];
  require.cache[id] = { exports: stub, loaded: true };
  t.after(() => {
    if (previous) require.cache[id] = previous;
    else delete require.cache[id];
    delete require.cache[require.resolve("../app/lesson-agent")];
  });
  const { installLessons } = require("../app/lesson-agent");
  let focus = true;
  const w = Object.assign(new EventEmitter(), {
    minimize() {
      focus = false;
    },
    hide() {
      focus = false;
    },
    isFocused: () => focus,
    isMinimized: () => !focus,
    isDestroyed: () => false,
    webContents: { send: (_, data) => events.push(data) },
  });
  const adapter = {
    state: () => ({ active: false }),
    lessonMap: async () => [
      { left: 100, top: 10, w: 150, h: 50, name: "Sample", role: "button" },
    ],
    lessonRun: (work) =>
      work(async (s) => {
        sent.push(s.label);
        if (s.label === "Unknown") throw Error("target unavailable");
      }),
    stop() {},
  };
  const host = {
    w,
    adapter,
    show: () => {
      focus = true;
    },
    occupied: () => false,
  };
  const a = installLessons(host);
  await a.handle({ op: "capture" });
  await shortcuts.get("CommandOrControl+Alt+L")();
  const click = events.find((x) => x.type === "capture").value;
  shortcuts.get("CommandOrControl+Alt+K")();
  assert.equal(shortcuts.size, 0);
  await a.handle({
    op: "save",
    value: {
      title: "Sample task",
      steps: [
        click,
        { kind: "manual", label: "Check the result" },
        { kind: "click", label: "Unknown" },
        click,
      ],
    },
  });
  const b = installLessons(host);
  assert(b.route("sample task"));
  assert.deepEqual(sent, []);
  const cancel = b.handle({ op: "arm" });
  b.stop();
  focus = true;
  assert.match((await cancel).error, /cancelled/);
  assert.equal(shortcuts.size, 0);
  const start = b.handle({ op: "arm" });
  focus = false;
  shortcuts.get("CommandOrControl+Alt+R")();
  assert.equal((await start).error, undefined);
  assert.equal(shortcuts.size, 0);
  assert.deepEqual(sent, ["Sample"]);
  const failure = await b.handle({ op: "continue" });
  assert.match(failure.error, /unavailable/);
  assert.match((await b.handle({ op: "run" })).error, /Inspect/);
  assert.deepEqual(sent, ["Sample", "Unknown"]);
  w.emit("closed");
});
