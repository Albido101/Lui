// 128 ms blocks of mono PCM at 16 kHz. Both capture and transcription
// require sustained energy, so long pauses do not dilute quiet speech.
class VoiceActivity {
  first = -1;
  last = 0;
  consecutive = 0;
  size = 0;
  push(samples) {
    let energy = 0;
    for (const x of samples) energy += x * x;
    const start = this.size;
    this.size += samples.length;
    if (energy > samples.length * 300 ** 2) {
      this.consecutive++;
      if (this.consecutive >= 2) {
        if (this.first < 0) this.first = Math.max(0, start - 2048);
        this.last = this.size;
      }
    } else this.consecutive = 0;
  }
  static trim(pcm) {
    const detector = new VoiceActivity();
    if (pcm.byteOffset % 2) pcm = Buffer.from(pcm);
    const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
    for (let i = 0; i < samples.length; i += 2048)
      detector.push(samples.subarray(i, i + 2048));
    if (!detector.last)
      throw Error(
        "No sustained speech detected. Move closer to your microphone and try again.",
      );
    return pcm.subarray(
      Math.max(0, detector.first - 8000) * 2,
      (detector.last + 8000) * 2,
    );
  }
}
if (typeof module !== "undefined") module.exports = { VoiceActivity };
