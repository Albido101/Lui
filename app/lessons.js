const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const { cleanName, hit, findLabel } = require("./controls/map");
const sensitive =
  /\b(?:payment|pay|submit|file return|sign|confirm|authori[sz]e|approve|delete|send|transfer|purchase|login|logout|sign in|upload|proceed to file|file gstr)\b|भुगतान|जमा करें|सबमिट|डिलीट/i;
function normalize(value) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(
      /(?:g\s*s\s*t\s*r|जी\s*एस\s*टी\s*आर)[\s-]*(?:3|३|three|तीन)[\s-]*(?:b\b|बी)/giu,
      " gstr3b ",
    )
    .replace(/डाउनलोड/gu, "download")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(
      (x) =>
        ![
          "hey",
          "lui",
          "please",
          "run",
          "workflow",
          "me",
          "my",
          "the",
          "for",
          "mujhe",
          "karke",
          "kar",
          "karo",
          "do",
          "मुझे",
          "करके",
          "कर",
          "दो",
          "करो",
        ].includes(x),
    )
    .sort()
    .join(" ");
}
function safe(value) {
  const name = typeof value === "string" ? cleanName(value) : "";
  if (
    !name ||
    /[{}]|(?:[A-Z0-9]{15}\b)|पासवर्ड|ओटीपी|पिन कोड|\b(?:pin|cvv|gstin|aadhaar|pan number)\b/i.test(
      name,
    )
  )
    throw Error(
      "Use a short, non-sensitive label. Never enter login details or IDs.",
    );
  return name;
}
function step(data) {
  if (!["click", "check", "manual"].includes(data?.kind))
    throw Error("Choose a step type.");
  const label = safe(data.label);
  if (data.kind === "click" && sensitive.test(label))
    throw Error("Use a manual step for sensitive actions.");
  return { kind: data.kind, label };
}
function capture(items, x, y) {
  const item = hit(items, x, y);
  if (
    !item ||
    item.role === "field" ||
    findLabel(items, { label: item.name }) !== item
  )
    throw Error(
      "Point at one uniquely named button or link, or add a manual step.",
    );
  return step({ kind: "click", label: item.name });
}
function lesson(data) {
  const title = safe(data?.title);
  if (
    !normalize(title) ||
    !Array.isArray(data.steps) ||
    !data.steps.length ||
    data.steps.length > 32
  )
    throw Error("Give your routine a specific name and 1–32 steps.");
  return { title, steps: data.steps.map(step) };
}
class Library {
  constructor(file) {
    this.file = file;
    this.rows = [];
    try {
      this.rows = JSON.parse(fs.readFileSync(file, "utf8")).map(lesson);
    } catch (e) {
      if (e.code !== "ENOENT") this.broken = true;
    }
  }
  commit(rows) {
    if (this.broken)
      throw Error(
        "Cannot read the routine library. Existing file left intact.",
      );
    if (rows.length > 100) throw Error("Keep up to 100 routines.");
    const tmp = this.file + "." + randomUUID();
    try {
      fs.writeFileSync(tmp, JSON.stringify(rows), { flag: "wx", mode: 0o600 });
      fs.renameSync(tmp, this.file);
    } finally {
      fs.rmSync(tmp, { force: true });
    }
    this.rows = rows;
  }
  save(data) {
    const entry = lesson(data);
    if (
      this.rows.some(
        (x) =>
          normalize(x.title) === normalize(entry.title) &&
          x.title !== data.original,
      )
    )
      throw Error("This routine already exists. Choose Edit to change it.");
    if (data.original && !this.rows.some((x) => x.title === data.original))
      throw Error("Refresh the routine library.");
    this.commit([...this.rows.filter((x) => x.title !== data.original), entry]);
    return entry;
  }
  remove(title) {
    this.commit(this.rows.filter((x) => x.title !== title));
  }
  match(goal) {
    const key = normalize(goal);
    const exact = this.rows.find((x) => normalize(x.title) === key);
    if (exact) return [exact];
    const parts = goal
      .split(/\s+(?:and then|then|aur phir|phir|फिर|और फिर)\s+|[;\n]+/iu)
      .filter(Boolean);
    if (!parts.length || parts.length > 6) return null;
    const results = parts.map((p) =>
      this.rows.find((x) => normalize(x.title) === normalize(p)),
    );
    if (results.some((x) => !x) || new Set(results).size !== results.length)
      return null;
    return results;
  }
}
function proposal(text, rows) {
  const cleaned = text.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, "");
  let values;
  try {
    values = JSON.parse(cleaned);
  } catch {
    throw Error("No clear plan returned. Try a more specific goal.");
  }
  if (!Array.isArray(values) || !values.length || values.length > 6)
    throw Error("Ask for one to six parts.");
  const used = new Set();
  return values.map((item) => {
    if (Number.isInteger(item) && rows[item] && !used.has(item)) {
      used.add(item);
      return rows[item];
    }
    if (typeof item === "string")
      return {
        title: "Manual checkpoint",
        steps: [{ kind: "manual", label: safe(item) }],
      };
    throw Error("Unknown or repeated routine. Review your goal.");
  });
}
function plan(rows) {
  if (!rows?.length) throw Error("Teach this task first.");
  const steps = rows.flatMap((row) =>
    row.steps.map((s) => ({ ...step(s), routine: row.title })),
  );
  if (steps.length > 64) throw Error("Split this request into shorter plans.");
  return steps;
}
module.exports = { Library, capture, normalize, plan, proposal, safe, step };
