const fs = require("node:fs");
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const { VoiceActivity } = require("./voice-activity");
const { wave } = require("./speech");
function transcribe(folder, pcm, language, signal) {
  if (
    !Buffer.isBuffer(pcm) ||
    pcm.length < 8000 ||
    pcm.length > 960000 ||
    pcm.length % 2 ||
    !["hi", "en"].includes(language)
  )
    throw Error("Record 1–30 seconds in Hindi or English.");
  pcm = VoiceActivity.trim(pcm);
  const audio = Buffer.from(wave(pcm, 16000).split(",")[1], "base64");
  const file = join(
    require("node:os").tmpdir(),
    "lui-" + require("node:crypto").randomUUID() + ".wav",
  );
  fs.writeFileSync(file, audio, { flag: "wx", mode: 0o600 });
  return new Promise((resolve, reject) => {
    const child = spawn(
      join(folder, "whisper-cli.exe"),
      [
        "-m",
        "ggml-base-q5_1.bin",
        "-l",
        language,
        "-nt",
        "-np",
        "-t",
        "4",
        "-f",
        file,
      ],
      {
        cwd: folder,
        windowsHide: true,
        signal,
        timeout: 60000,
        env: { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH },
      },
    );
    let output = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (s) => {
      output += s;
    });
    child.stderr.resume();
    child.stdin.on("error", () => {});
    child.on("error", () => {});
    child.on("close", (code) => {
      const text = output
        .trim()
        .replace(/[।.]+$/, "")
        .trim();
      if (signal?.aborted || code !== 0 || !text)
        reject(Error("Could not recognize speech. Try again."));
      else resolve(text.slice(0, 1500));
    });
    child.stdin.end();
  }).finally(() => fs.rmSync(file, { force: true, maxRetries: 3 }));
}
module.exports = { transcribe };
