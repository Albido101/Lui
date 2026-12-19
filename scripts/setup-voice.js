const fs = require("node:fs");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { model, modelDigest } = require("../app/whisper");
const file = join(__dirname, "..", "offline-win", model);
const verified = bytes => createHash("sha256").update(bytes).digest("hex") === modelDigest;
async function setup() {
  if (fs.existsSync(file) && verified(fs.readFileSync(file))) return;
  console.log("Downloading the 60 MB Whisper model for local speech recognition...");
  const url = "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/" + model;
  const response = await fetch(url, {signal: AbortSignal.timeout(240000)});
  if (!response.ok) throw Error("Model download failed (" + response.status + ")");
  const data = Buffer.from(await response.arrayBuffer());
  if (!verified(data)) throw Error("Model verification failed.");
  fs.writeFileSync(file, data);
  console.log("Offline speech is ready.");
}
setup().catch(error => { console.error(error.message); process.exitCode = 1; });
