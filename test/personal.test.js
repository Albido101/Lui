const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { Personal, report, draft, localDay } = require("../app/personal");
const { Planner, parse } = require("../app/planner");
function file(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lui-day-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, "items.json");
}
test("review links use fixed hosts and preserve unicode and event time", () => {
  const data = {
    text: "दिन & plans #2",
    phone: "+91 99999 99999",
    due: Date.UTC(2027, 0, 1, 2),
  };
  const wa = new URL(draft("whatsapp", data)),
    cal = new URL(draft("calendar", data));
  assert.equal(wa.hostname, "wa.me");
  assert.equal(wa.pathname, "/919999999999");
  assert.equal(wa.searchParams.get("text"), data.text);
  assert.equal(cal.hostname, "calendar.google.com");
  assert.equal(
    cal.searchParams.get("dates"),
    "20270101T020000Z/20270101T023000Z",
  );
  assert.throws(() =>
    draft("whatsapp", { ...data, phone: "https://bad.test" }),
  );
  assert.throws(() => draft("calendar", { ...data, due: NaN }));
});
test("conversation memory is opt-in, bounded, persists, can be disabled and erased", (t) => {
  const f = file(t),
    storage = {
      isEncryptionAvailable: () => true,
      encryptString: (s) => Buffer.from(s),
      decryptString: (b) => b.toString(),
    };
  const p = new Personal(f, storage);
  p.remember("hidden", "answer");
  assert.equal(p.history().length, 0);
  p.preferences({ name: "A", morning: "08:10", memory: true });
  for (let i = 0; i < 55; i++) p.remember("hello " + i, "reply " + i);
  p.remember("violet", "favourite");
  p.remember("a", "first");
  p.remember("b", "second");
  const next = new Personal(f, storage);
  assert.equal(next.history().length, 50);
  assert.match(next.context("violet"), /favourite/);
  assert.equal(fs.readFileSync(f, "utf8").includes("violet"), false);
  next.preferences({ name: "A", morning: "", memory: false });
  assert.equal(next.context("violet"), "");
  next.save({ history: [] });
  assert.equal(new Personal(f, storage).history().length, 0);
});
test("scheduled briefing fires once per local day", (t) => {
  const p = new Personal(file(t), {});
  p.preferences({ name: "A", morning: "08:30", memory: false });
  const now = new Date(2027, 0, 2, 8, 30);
  assert(!p.morningDue(+now - 1));
  assert(p.morningDue(+now));
  p.save({ last: localDay(now) });
  assert(!p.morningDue(+now + 60000));
  assert(p.morningDue(+new Date(2027, 0, 3, 9)));
});
test("recurring alarms skip missed days and preserve original time after snoozing", (t) => {
  let now = +new Date(2026, 11, 31, 18);
  const p = new Planner(file(t), () => now);
  const a = parse("set an alarm for 7:30 am daily", now);
  assert.equal(a.alarm, true);
  assert.equal(a.repeat, "daily");
  p.update("add", a);
  const id = p.items[0].id;
  now = +new Date(2027, 0, 5, 8);
  p.update("sent", id);
  assert.equal(p.items[0].due, +new Date(2027, 0, 6, 7, 30));
  p.update("snooze", id);
  now += 600000;
  p.update("sent", id);
  assert.equal(p.items[0].due, +new Date(2027, 0, 6, 7, 30));
  assert.equal(parse("remind me weekly at 9 am to run", now).repeat, "weekly");
  assert.equal(parse("रोज सुबह ७ बजे याद दिलाना योग", now).repeat, "daily");
  assert.equal(parse("दस मिनट बाद याद दिलाना कॉल", now).due, now + 600000);
  assert.equal(parse("remind me in ten minutes to call", now).text, "call");
});
test("seven-day report counts completed tasks, undone tasks, notes and upcoming reminders", (t) => {
  const now = +new Date(2027, 2, 10, 8),
    p = new Planner(file(t), () => now);
  for (const s of [
    "note tea",
    "remind me in 5 minutes to call",
    "task breakfast",
  ])
    p.update("add", parse(s, now));
  const id = p.items[0].id;
  p.update("toggle", id);
  const r = report(p.items, now, "A");
  assert.equal(r.done, 1);
  assert.equal(r.notes, 1);
  assert.equal(r.days[6].count, 1);
  assert.match(r.next, /call/);
  p.update("toggle", id);
  assert.equal(report(p.items, now).open, 1);
});

test("natural Hindi microphone phrases match the intended reminder", () => {
  for (const phrase of [
    "दस मिनट बाद याद दिलाना पानी पीना",
    "मुझे १० मिनट के बाद याद दिलाओ कि पानी पीना",
    "दस मिनट बाद, याद दिलाना, पानी पीना",
  ]) {
    assert.deepEqual(parse(phrase, 0), {
      kind: "reminder",
      due: 600000,
      text: "पानी पीना",
    });
  }
});

test("speech survives long silence, isolated spikes and silence do not trigger recognition", () => {
  const { VoiceActivity } = require("../app/voice-activity");
  const data = Buffer.alloc(32000 * 15);
  assert.throws(() => VoiceActivity.trim(data));
  data.writeInt16LE(32000, 256);
  assert.throws(() => VoiceActivity.trim(data));
  for (let i = 320000; i < 352000; i += 2)
    data.writeInt16LE(i % 4 ? 420 : -420, i);
  const cut = VoiceActivity.trim(data);
  assert(cut.length >= 32000 && cut.length < 80000);
});

test("real Hindi speech transcription variants preserve the reminder body", () => {
  for (const text of [
    "10 MINUTES BADIYAD DILANA PAANI PINA",
    "10 MINUTES BADI YADD DILANA PAANI PINA",
    "10 minutes بعد یاددلانا پانیپینا",
    "10 minute baad yaad dilana PAANI PINA",
  ]) {
    const result = parse(text, 0);
    assert.equal(result?.due, 600000);
    assert.equal(
      result.text,
      text.split(" ").at(-1) === "پانیپینا" ? "پانیپینا" : "PAANI PINA",
    );
  }
});
