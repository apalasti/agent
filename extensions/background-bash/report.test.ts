import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { loadConfig } from "./config.ts";
import { OutputTail } from "./output-tail.ts";

const PI = "@earendil-works/pi-coding-agent";
const PI_ENTRY = `${process.env.HOME}/.pi/agent/install/releases/1.4.0/node_modules/${PI}/dist/index.js`;
registerHooks({ resolve: (specifier, context, next) => next(specifier === PI ? PI_ENTRY : specifier, context) });
const { finalReport, statusReport } = await import("./report.ts");
type Managed = import("./process-manager.ts").Managed;

const config = loadConfig({});
const T0 = 1_000_000;

function managed(overrides: Partial<Managed> = {}): Managed {
  return {
    pgid: 23147,
    command: "uv run pytest -q",
    cwd: "/tmp",
    startedAt: T0,
    logPath: "/tmp/pi-background-bash/s/23147.log",
    output: new OutputTail(),
    redirects: [],
    redirectSamples: [],
    delegated: false,
    background: true,
    waiting: 0,
    reported: false,
    nudges: 0,
    exit: new Promise(() => {}),
    ...overrides,
  };
}

describe("statusReport", () => {
  it("has the documented shape", () => {
    const output = new OutputTail();
    output.append(Buffer.from(`${"x".repeat(2100)}\n`), T0 + 1_000);
    output.append(Buffer.from("collected 12 items\n"), T0 + 2_000);
    const m = managed({ output, lastOutputAt: T0 + 2_000 });
    assert.equal(
      statusReport(m, T0 + 72_000, config),
      [
        "Still running after 72s: `uv run pytest -q`",
        "PGID 23147 · no output for 70s · log 2.1 KB (+0 B in the last 60s)",
        "Last output:",
        `${"x".repeat(2100)}\ncollected 12 items`,
        "Full output: /tmp/pi-background-bash/s/23147.log",
        "Decide: bash_process wait (pgid 23147, up to 300s), peek, or kill. It is killed at 30m.",
      ].join("\n"),
    );
  });

  it("says when there is no output yet, and keeps only 15 lines", () => {
    assert.match(statusReport(managed(), T0 + 5_000, config), /no output for 5s · log 0 B \(\+0 B in the last 5s\)\nLast output:\n\(no output yet\)\n/);
    const output = new OutputTail();
    for (let i = 1; i <= 20; i++) output.append(Buffer.from(`line ${i}\n`), T0);
    const report = statusReport(managed({ output, lastOutputAt: T0 }), T0 + 1_000, config);
    assert.match(report, /Last output:\nline 6\n/);
    assert.match(report, /line 20\nFull output/);
  });

  it("adds the growth of a redirect target", () => {
    const cwd = mkdtempSync(join(tmpdir(), "bg-bash-report-"));
    writeFileSync(join(cwd, "out.log"), "y".repeat(14 * 1024));
    const m = managed({
      command: "uv run pytest -q > out.log",
      cwd,
      redirects: ["out.log"],
      redirectSamples: [{ at: T0, bytes: 0 }],
    });
    assert.match(statusReport(m, T0 + 60_000, config), /· log\+out\.log 14\.0 KB \(\+14\.0 KB in the last 60s\)/);
    m.redirectSamples.push({ at: T0 + 65_000, bytes: 14 * 1024 });
    assert.match(statusReport(m, T0 + 130_000, config), /\(\+0 B in the last 60s\)/);
    rmSync(cwd, { recursive: true });
  });

  it("warns about delegated commands", () => {
    const report = statusReport(managed({ command: "docker compose up", delegated: true }), T0 + 61_000, config);
    assert.match(report, /\nRuns in a container or remote host: killing the client may leave it running; check docker ps \/ docker stop\.$/);
  });

  it("shows a multi-line command in a fence", () => {
    const report = statusReport(managed({ command: "cd x\nmake" }), T0 + 61_000, config);
    assert.match(report, /^Still running after 61s:\n```\ncd x\nmake\n```\nPGID/);
  });
});

describe("finalReport", () => {
  it("matches pi's bash for a foreground command", () => {
    const output = new OutputTail();
    output.append(Buffer.from("ok\n"));
    assert.equal(finalReport(managed({ output, background: false }), { exitCode: 0 }), "ok");
    assert.equal(finalReport(managed({ background: false }), { exitCode: 2 }), "(no output)\n\nCommand exited with code 2");
    assert.equal(finalReport(managed({ output, background: false }), { exitCode: 143, killedBy: "abort" }), "ok\n\nCommand aborted");
  });

  it("describes how a background command ended", () => {
    const output = new OutputTail();
    output.append(Buffer.from("3 passed\n"));
    const m = managed({ output, command: "uv run pytest -q > out.log", redirects: ["out.log"] });
    const exitedAt = (ms: number) => ({ ...m, startedAt: Date.now() - ms });
    assert.equal(
      finalReport(exitedAt(170_000), { exitCode: 0 }),
      [
        "Exited with code 0 after 170s: `uv run pytest -q > out.log`",
        "Output was redirected to out.log.",
        "Last output:",
        "3 passed",
        "Full output: /tmp/pi-background-bash/s/23147.log",
      ].join("\n"),
    );
    assert.match(finalReport(exitedAt(40_000), { exitCode: 143, signal: "SIGTERM", killedBy: "agent" }), /^Killed after 40s \(exit 143, SIGTERM\): /);
    assert.match(finalReport(exitedAt(1_800_000), { exitCode: 143, signal: "SIGTERM", killedBy: "ceiling" }), /^Killed at the ceiling after 1800s \(exit 143, SIGTERM\): /);
  });

  it("reports the run time up to the exit, not up to the report", () => {
    const m = managed({ startedAt: Date.now() - 115_000, endedAt: Date.now() - 25_000 });
    assert.match(finalReport(m, { exitCode: 143, signal: "SIGTERM", killedBy: "ceiling" }), /^Killed at the ceiling after 90s /);
  });

  it("adds the container hint when a delegated command is killed", () => {
    const m = managed({ command: "docker run img", delegated: true });
    assert.match(finalReport(m, { exitCode: 143, killedBy: "agent" }), /Runs in a container or remote host/);
    assert.doesNotMatch(finalReport(m, { exitCode: 0 }), /Runs in a container/);
  });

  it("truncates long output like pi does, pointing at the log", () => {
    const output = new OutputTail();
    for (let i = 1; i <= 3000; i++) output.append(Buffer.from(`${i}\n`));
    const report = finalReport(managed({ output, background: false }), { exitCode: 0 });
    assert.match(report, /^1001\n/);
    assert.match(report, /\n3000\n\n\[Showing the last 2000 lines\. Full output: \/tmp\/pi-background-bash\/s\/23147\.log\]$/);
  });
});
