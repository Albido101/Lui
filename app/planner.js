const fs = require("node:fs");
const { randomUUID } = require("node:crypto");

function parse(input, now = Date.now()) {
  const text = input
    .trim()
    .replace(/^(?:hey |hi |hello )?(?:lui|jiwa)[, ]+/i, "");
  if (
    /^(?:my planner|show (?:my )?(?:notes|reminders|tasks)|notes dikhao|reminders dikhao|नोट्स दिखाओ)$/i.test(
      text,
    )
  )
    return { show: true };
  const item =
    /^(note karo|note|save note|याद रखो|नोट करो|todo|add task|task|काम जोड़ो)(?:\s*:\s*|\s+)(.+)$/i.exec(
      text,
    );
  if (item)
    return {
      kind: /^(todo|add task|task|काम जोड़ो)$/i.test(item[1]) ? "task" : "note",
      text: item[2].trim(),
    };
  // Normalize Hindi suffix order before parsing. Keep the original message and numerals.
  const normalized = text
    .replace(
      /^(\d+|[०-९]+|das|दस) (minutes?|mins?|मिनट|hours?|घंटे) (?:ba+di?|बाद|بعد)[ ,]*(?:ya+d+|याद|یاد) *(?:dila+na+|दिलाना|دلانا)[, :]+(.+)$/iu,
      (_, n, unit, message) =>
        (/^das$/i.test(n) ? "10" : n) +
        " " +
        unit +
        " baad yaad dilana " +
        message,
    )

    .replace(
      /^(मुझे )?(.+?) (मिनट|घंटे|घंटा) (?:के )?बाद[,।]? याद (?:दिलाओ|दिलाना|दिला देना|दिलाएं|दिलाएँ)[,।]? (?:कि )?(.+)$/u,
      "$1$2 $3 बाद याद दिलाना $4",
    )
    .replace(/^(मुझे )?(.+?) याद दिला(?:ना|ओ| देना)[।.]?$/, "$1$2 याद दिलाना")
    .replace(
      /^(रोज|रोज़|हर दिन|हर हफ्ते|roz) (.+? (?:बजे|baje)) (.+?) (?:याद दिलाना|yaad dilana)$/i,
      "$1 $2 yaad dilana $3",
    )
    .replace(
      /^(?:mujhe |मुझे )?((?:aaj|kal|आज|कल) .+? (?:baje|बजे)|\S+ \S+ (?:baad|बाद)) (.+?) (?:yaad dilana|याद दिलाना)$/i,
      "$1 yaad dilana $2",
    );
  const spoken = normalized.replace(
    /^(remind me in |(?:मुझे |mujhe )?)(one|two|three|four|five|ten|fifteen|twenty|thirty|एक|दो|तीन|पाँच|पांच|दस|पंद्रह|बीस|तीस) /i,
    (_, prefix, num) =>
      prefix +
      {
        one: 1,
        two: 2,
        three: 3,
        four: 4,
        five: 5,
        ten: 10,
        fifteen: 15,
        twenty: 20,
        thirty: 30,
        एक: 1,
        दो: 2,
        तीन: 3,
        पाँच: 5,
        पांच: 5,
        दस: 10,
        पंद्रह: 15,
        बीस: 20,
        तीस: 30,
      }[num.toLowerCase()] +
      " ",
  );
  const digits = spoken.replace(/[०-९]/g, (d) =>
    String(d.charCodeAt(0) - 2406),
  );
  const delay =
    /^remind me in (\d+) (minutes?|mins?|hours?|hrs?) (?:to )?(.+)$/i.exec(
      digits,
    ) ||
    /^(?:mujhe |मुझे )?(\d+) (minute?s?|mins?|hours?|मिनट|ghanta|ghante|घंटा|घंटे|घंटों) (?:baad|बाद) (?:yaad dilana|याद दिलाना)[:, ]+(.+)$/i.exec(
      digits,
    );
  if (delay) {
    const minutes = Number(delay[1]) * (/^(h|g|घ)/i.test(delay[2]) ? 60 : 1);
    if (minutes >= 1 && minutes <= 525600)
      return {
        kind: "reminder",
        due: now + minutes * 60000,
        text: normalized.slice(-delay[3].length),
      };
  }
  const repeated =
    /^(?:remind me (daily|weekly|every day|every week) at |(roz|रोज|रोज़|हर दिन|हर हफ्ते) )(.*)$/i.exec(
      digits,
    );
  const alarm =
    /^(?:set (?:an )?alarm for|alarm at|अलार्म) (\d{1,2}(?::\d{2})?\s*(?:am|pm)?)(?: (?:daily|रोज))?$/i.exec(
      digits,
    );
  if (repeated || alarm) {
    const hindi = repeated?.[2];
    const tail = alarm
      ? alarm[1].trim() + " to Alarm"
      : spoken.slice(-repeated[3].length);
    const at = (day) =>
      parse(
        (hindi
          ? day
            ? "kal "
            : "aaj "
          : "remind me " + (day ? "tomorrow" : "today") + " at ") + tail,
        now,
      );
    let value = at(false);
    if (!value?.due) value = at(true);
    if (!value?.due) return { error: "Choose a valid time in Planner." };
    return {
      ...value,
      alarm: !!alarm,
      repeat: alarm
        ? /daily|रोज/i.test(digits)
          ? "daily"
          : "once"
        : /week|हफ्ते/i.test(repeated[1] || hindi)
          ? "weekly"
          : "daily",
    };
  }
  const clock =
    /^(?:remind me (today|tomorrow) at |(?:mujhe |मुझे )?(aaj|kal|आज|कल) )(?:(subah|सुबह|shaam|sham|शाम|dopahar|दोपहर) )?(\d{1,2})(?::(\d{2}))?\s*(am|pm)? (?:to |(?:baje|बजे) (?:yaad dilana|याद दिलाना)[:, ]+)(.+)$/i.exec(
      digits,
    );
  if (clock) {
    const [, day, hindi, part, h, m = "0", explicit, body] = clock;
    const inferred = part ? (/^(subah|सुबह)$/i.test(part) ? "am" : "pm") : null;
    const period = explicit?.toLowerCase() || inferred;
    if (inferred && inferred !== period)
      return { error: "Check AM or PM and try again." };
    if (+m < 60 && (period ? +h >= 1 && +h <= 12 : +h <= 23)) {
      const date = new Date(now);
      if (/^(tomorrow|kal|कल)$/i.test(day || hindi))
        date.setDate(date.getDate() + 1);
      const hour = period ? (+h % 12) + (/pm/i.test(period) ? 12 : 0) : +h;
      date.setHours(hour, +m, 0, 0);
      if (+date > now && date.getHours() === hour)
        return {
          kind: "reminder",
          due: +date,
          text: normalized.slice(-body.length),
        };
    }
  }
  if (
    /^(?:remind me\b|note$|task$|todo$|(?:mujhe |मुझे )?(?:\d+|kal|aaj|आज|कल) .*(?:yaad dilana|याद दिलाना))/i.test(
      text,
    )
  )
    return {
      error:
        "Try “remind me in 10 minutes to call” or choose a future time in Planner.",
    };
}

function valid(row) {
  return (
    row &&
    typeof row.id === "string" &&
    typeof row.text === "string" &&
    row.text.trim() &&
    row.text.length <= 500 &&
    ["task", "note", "reminder"].includes(row.kind) &&
    (row.kind !== "reminder" ||
      (Number.isSafeInteger(row.due) &&
        row.due > 0 &&
        row.due <= 8640000000000000))
  );
}
class Planner {
  constructor(file, now = Date.now) {
    this.file = file;
    this.now = now;
    this.items = [];
    try {
      const rows = JSON.parse(fs.readFileSync(file, "utf8"));
      if (!Array.isArray(rows) || !rows.every(valid))
        throw Error("Invalid planner");
      this.items = rows;
    } catch (e) {
      if (e.code !== "ENOENT") this.unavailable = true;
    }
  }
  update(op, data) {
    if (this.unavailable)
      throw Error("Planner unavailable. Check your local planner file.");
    let rows = this.items.slice();
    if (op === "add") {
      if (rows.length >= 500)
        throw Error("Planner is full. Remove an old item first.");
      const row = {
        id: randomUUID(),
        created: this.now(),
        kind: data?.kind,
        text: typeof data?.text === "string" ? data.text.trim() : "",
      };
      if (row.kind === "reminder") {
        row.due = data.due;
        row.alarm = data.alarm === true;
        row.repeat = ["daily", "weekly"].includes(data.repeat)
          ? data.repeat
          : "once";
      }
      if (!valid(row))
        throw Error("Use 1–500 characters and a valid date for reminders.");
      if (row.due <= this.now()) throw Error("Choose a future time.");
      rows.unshift(row);
    } else {
      const index = rows.findIndex((row) => row.id === data);
      if (index < 0) throw Error("Item no longer available.");
      const row = { ...rows[index] };
      if (op === "remove") rows.splice(index, 1);
      else {
        if (op === "toggle" && row.kind === "task") {
          row.done = !row.done;
          row.completed = row.done ? this.now() : null;
        } else if (op === "snooze" && row.kind === "reminder") {
          if (row.repeat === "daily" || row.repeat === "weekly")
            row.resume = row.resume || row.due;
          row.due = this.now() + 600000;
          row.sent = false;
        } else if (op === "sent" && row.kind === "reminder") {
          row.lastDue = this.now();
          if (row.repeat === "daily" || row.repeat === "weekly") {
            const date = new Date(row.resume || row.due),
              step = row.repeat === "weekly" ? 7 : 1;
            const days = Math.floor(
              (this.now() - date.getTime()) / 86400000 / step,
            );
            date.setDate(date.getDate() + Math.max(days, 0) * step);
            while (+date <= this.now()) date.setDate(date.getDate() + step);
            row.due = +date;
            delete row.resume;
          } else row.sent = true;
        } else throw Error("Invalid action.");
        rows[index] = row;
      }
    }
    const tmp = this.file + "." + randomUUID();
    try {
      fs.writeFileSync(tmp, JSON.stringify(rows), { mode: 0o600, flag: "wx" });
      fs.renameSync(tmp, this.file);
    } catch {
      try {
        fs.unlinkSync(tmp);
      } catch {}
      throw Error("Could not save Planner. Check disk space and permissions.");
    }
    this.items = rows;
  }
  pending() {
    return this.items.filter(
      (row) => row.kind === "reminder" && !row.sent && row.due <= this.now(),
    );
  }
}
module.exports = { Planner, parse };
