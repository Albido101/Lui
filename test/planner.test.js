const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { Planner, parse } = require("../app/planner");
function file(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lui-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, "planner.json");
}
test("English, Hinglish and Hindi commands preserve note content", () => {
  assert.equal(
    parse("Hey Lui, note karo buy milk and tea").text,
    "buy milk and tea",
  );
  assert.equal(parse("याद रखो मेरा नंबर १२३").text, "मेरा नंबर १२३");
  assert.equal(parse("add task send report").kind, "task");
  assert.equal(parse("show my reminders").show, true);
  assert.equal(parse("notepad kholo"), undefined);
  assert.equal(parse("type remind me in 5 minutes to go"), undefined);
});
test("relative and tomorrow reminders use local time", () => {
  const now = +new Date(2026, 11, 31, 21, 30);
  for (const input of [
    "remind me in 10 minutes to call",
    "10 minute baad yaad dilana call",
    "१० मिनट बाद याद दिलाना call",
  ])
    assert.deepEqual(parse(input, now), {
      kind: "reminder",
      due: now + 600000,
      text: "call",
    });
  for (const input of [
    "kal 9:15 am baje yaad dilana call",
    "remind me tomorrow at 9:15 am to call",
    "कल ९:१५ बजे याद दिलाना call",
  ])
    assert.equal(parse(input, now).due, +new Date(2027, 0, 1, 9, 15));
  for (const input of [
    "remind me today at 9 am to go",
    "remind me in 0 minutes to call",
    "remind me tomorrow at 25:30 to call",
  ])
    assert.ok(parse(input, now).error);
});
test("overdue reminders survive restart, notify once and can be snoozed", (t) => {
  let now = 100;
  const p = file(t),
    a = new Planner(p, () => now);
  a.update("add", parse("remind me in 1 minute to go", now));
  assert.equal(a.pending().length, 0);
  now += 61000;
  const b = new Planner(p, () => now),
    id = b.pending()[0].id;
  b.update("sent", id);
  assert.equal(new Planner(p, () => now).pending().length, 0);
  b.update("snooze", id);
  now += 600000;
  assert.equal(b.pending().length, 1);
  b.update("remove", id);
  assert.equal(b.items.length, 0);
});
test("tasks can be completed and invalid input cannot change saved data", (t) => {
  const p = file(t),
    a = new Planner(p);
  a.update("add", parse("todo milk"));
  a.update("toggle", a.items[0].id);
  assert.equal(new Planner(p).items[0].done, true);
  for (const data of [
    { text: "", kind: "task" },
    { kind: "reminder", due: 1, text: "past" },
    { text: "x".repeat(501), kind: "note" },
  ])
    assert.throws(() => a.update("add", data));
  fs.writeFileSync(p, "broken");
  assert.throws(() => new Planner(p).update("add", parse("note test")));
  assert.equal(fs.readFileSync(p, "utf8"), "broken");
});

test("Hindi time phrases support both word orders without changing the message", () => {
  const now = +new Date(2026, 11, 31, 21, 30);
  for (const command of [
    "कल शाम ५ बजे मीटिंग २ याद दिलाना",
    "kal shaam 5 baje yaad dilana मीटिंग २",
  ])
    assert.deepEqual(parse(command, now), {
      kind: "reminder",
      due: +new Date(2027, 0, 1, 17),
      text: "मीटिंग २",
    });
  assert.equal(parse("मुझे १ घंटा बाद दवा याद दिलाना", now).due, now + 3600000);
  assert.ok(parse("kal subah 25 baje yaad dilana call", now).error);
});
