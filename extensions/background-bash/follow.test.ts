import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const FOLLOW = fileURLToPath(new URL("./follow.mjs", import.meta.url));
const dirs: string[] = [];
after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function setup(handoffInMs: number) {
  const dir = mkdtempSync(join(tmpdir(), "bg-bash-follow-"));
  dirs.push(dir);
  const ctl = { logPath: join(dir, "1.log"), handoffAt: Date.now() + handoffInMs, donePath: join(dir, "1.done") };
  const ctlPath = join(dir, "1.ctl.json");
  writeFileSync(ctlPath, JSON.stringify(ctl));
  return { ...ctl, ctlPath };
}

function follow(ctlPath: string) {
  const child = spawn(process.execPath, [FOLLOW, ctlPath], { stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (b: Buffer) => (stdout += b));
  child.stderr.on("data", (b: Buffer) => (stderr += b));
  const exited = new Promise<number | null>((resolve) => child.on("close", (code) => resolve(code)));
  return { child, exited, stdout: () => stdout, stderr: () => stderr };
}

async function until(condition: () => boolean, ms = 3000) {
  const deadline = Date.now() + ms;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("condition not met in time");
    await sleep(10);
  }
}

describe("follow.mjs", () => {
  it("streams a log that appears and grows, and exits with the real code when done", async () => {
    const { logPath, donePath, ctlPath } = setup(10_000);
    const shim = follow(ctlPath);
    await sleep(150);
    appendFileSync(logPath, "first\n");
    await until(() => shim.stdout().includes("first"));
    assert.equal(shim.stdout(), "first\n");
    appendFileSync(logPath, "second\n");
    await until(() => shim.stdout().includes("second"));
    appendFileSync(logPath, "last\n");
    writeFileSync(donePath, JSON.stringify({ exitCode: 7 }));
    assert.equal(await shim.exited, 7);
    assert.equal(shim.stdout(), "first\nsecond\nlast\n");
    assert.equal(shim.stderr(), "");
  });

  it("exits 0 with a marker line at the handoff point", async () => {
    const { logPath, ctlPath } = setup(400);
    writeFileSync(logPath, "partial\n");
    const started = Date.now();
    const shim = follow(ctlPath);
    assert.equal(await shim.exited, 0);
    const took = Date.now() - started;
    assert.ok(took >= 400 && took < 1000, `took ${took}ms`);
    const lines = shim.stdout().trimEnd().split("\n");
    assert.equal(lines[0], "partial");
    assert.match(lines.at(-1)!, /^\[background-bash\] still running, handed off/);
  });

  it("starts fast", async (t) => {
    const { logPath, donePath, ctlPath } = setup(10_000);
    writeFileSync(logPath, "out\n");
    writeFileSync(donePath, JSON.stringify({ exitCode: 0 }));
    const times: number[] = [];
    for (let i = 0; i < 5; i++) {
      const started = performance.now();
      const shim = follow(ctlPath);
      assert.equal(await shim.exited, 0);
      assert.equal(shim.stdout(), "out\n");
      times.push(Math.round(performance.now() - started));
    }
    t.diagnostic(`spawn to exit, done already written: ${times.join(", ")} ms`);
    assert.ok(Math.min(...times) < 200, `fastest ${Math.min(...times)}ms`);
  });
});
