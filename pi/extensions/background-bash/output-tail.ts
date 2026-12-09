import { StringDecoder } from "node:string_decoder";

const MAX_TEXT = 64 * 1024;
const MAX_SAMPLES = 600;
const ESCAPES = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-_]|[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

export class OutputTail {
  bytes = 0;
  private text = "";
  private decoder = new StringDecoder("utf8");
  private samples: { at: number; bytes: number }[] = [];

  append(b: Buffer, at = Date.now()): void {
    this.bytes += b.length;
    const last = this.samples.at(-1);
    if (last && last.at === at) last.bytes += b.length;
    else this.samples.push({ at, bytes: b.length });
    if (this.samples.length > MAX_SAMPLES) this.samples.shift();

    this.text += this.decoder.write(b).replace(ESCAPES, "");
    if (this.text.length > MAX_TEXT) {
      const cut = this.text.indexOf("\n", this.text.length - MAX_TEXT);
      this.text = this.text.slice(cut === -1 ? this.text.length - MAX_TEXT : cut + 1);
    }
  }

  lines(n: number): string {
    const lines = this.text.replace(/\s+$/, "").split("\n");
    return lines.slice(Math.max(0, lines.length - n)).join("\n");
  }

  bytesSince(ms: number): number {
    let total = 0;
    for (let i = this.samples.length - 1; i >= 0 && this.samples[i].at >= ms; i--) total += this.samples[i].bytes;
    return total;
  }
}
