import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";

const POLL_MS = 50;
const HANDOFF_MARKER = "[background-bash] still running, handed off to the background\n";

const { logPath, handoffAt, donePath } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const buffer = Buffer.alloc(256 * 1024);
let fd;
let position = 0;

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return undefined;
  }
}

async function write(chunk) {
  if (!process.stdout.write(chunk)) await once(process.stdout, "drain");
}

async function drain() {
  if (fd === undefined) {
    try {
      fd = openSync(logPath, "r");
    } catch {
      return;
    }
  }
  let n;
  while ((n = readSync(fd, buffer, 0, buffer.length, position)) > 0) {
    position += n;
    await write(Buffer.from(buffer.subarray(0, n)));
  }
}

while (true) {
  const done = readJson(donePath);
  await drain();
  if (done) {
    process.exitCode = done.exitCode;
    break;
  }
  if (Date.now() >= handoffAt) {
    await write(HANDOFF_MARKER);
    break;
  }
  await sleep(Math.min(POLL_MS, Math.max(0, handoffAt - Date.now())));
}
if (fd !== undefined) closeSync(fd);
