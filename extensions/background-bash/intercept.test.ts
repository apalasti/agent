import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { loadConfig } from "./config.ts";

const PI = "@earendil-works/pi-coding-agent";
const PI_ENTRY = `${process.env.HOME}/.pi/agent/install/releases/1.4.0/node_modules/${PI}/dist/index.js`;
registerHooks({ resolve: (specifier, context, next) => next(specifier === PI ? PI_ENTRY : specifier, context) });
const { ProcessManager } = await import("./process-manager.ts");
const { registerInterception } = await import("./intercept.ts");
type ExtensionAPI = import("@earendil-works/pi-coding-agent").ExtensionAPI;
type Handler = (event: any, ctx: any) => unknown;

const managers: InstanceType<typeof ProcessManager>[] = [];
const dirs: string[] = [];
after(async () => {
  await Promise.all(managers.map((manager) => manager.shutdown()));
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

async function setup({ initialize = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "bg-bash-intercept-"));
  dirs.push(dir);
  const config = { ...loadConfig({}), outputDir: join(dir, "out") };
  const manager = new ProcessManager(config, { onBackgroundExit: () => {}, onCeiling: () => {} });
  managers.push(manager);
  if (initialize) await manager.initialize("session-1");
  const handlers = new Map<string, Handler[]>();
  const fakePi = { on: (name: string, handler: Handler) => handlers.set(name, [...(handlers.get(name) ?? []), handler]) };
  registerInterception(fakePi as unknown as ExtensionAPI, manager, config);
  const notices: string[] = [];
  const abort = new AbortController();
  const ctx = {
    cwd: dir,
    hasUI: true,
    ui: { notify: (message: string) => notices.push(message) },
    sessionManager: { getSessionId: () => "session-1", getSessionFile: () => undefined },
    model: undefined,
    get signal() {
      return abort.signal;
    },
  };
  const emit = async (name: string, event: object) => {
    let result: unknown;
    for (const handler of handlers.get(name) ?? []) result = (await handler(event, ctx)) ?? result;
    return result as any;
  };
  let nextId = 0;
  const call = async (input: { command: string; timeout?: number }) => {
    const event = { type: "tool_call", toolName: "bash", toolCallId: `call-${++nextId}`, input: { ...input } };
    await emit("tool_call", event);
    return event;
  };
  const result = (event: { toolCallId: string; input: object }, owner: { text: string; isError: boolean; details?: object }) =>
    emit("tool_result", {
      type: "tool_result",
      toolName: "bash",
      toolCallId: event.toolCallId,
      input: event.input,
      content: [{ type: "text", text: owner.text }],
      details: owner.details,
      isError: owner.isError,
    });
  const controlFiles = () => readdirSync(join(dir, "out"), { recursive: true }).map(String).filter((f) => /\.(ctl\.json|done)$/.test(f));
  return { dir, manager, emit, call, result, notices, abort, controlFiles };
}

function runShell(command: string) {
  const child = spawn("/bin/bash", ["-c", command], { stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", (b: Buffer) => (output += b));
  child.stderr.on("data", (b: Buffer) => (output += b));
  const exited = new Promise<number | null>((resolve) => child.on("close", (code) => resolve(code)));
  return { child, exited, output: () => output };
}

function groupAlive(pgid: number): boolean {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
}

describe("interception", () => {
  it("rewrites a bash call into the follower and drops the timeout", async () => {
    const { manager, call } = await setup();
    const event = await call({ command: "echo hi; exit 3", timeout: 5 });
    assert.match(event.input.command, /^'[^']+' '[^']+\/follow\.mjs' '[^']+\.ctl\.json'$/);
    assert.equal("timeout" in event.input, false);
    const shim = runShell(event.input.command);
    assert.equal(await shim.exited, 3);
    assert.equal(shim.output(), "hi\n");
    assert.equal(manager.active().length, 0);
  });

  it("leaves no control files behind, finished in the foreground or after a handoff", async () => {
    const { call, result, controlFiles } = await setup();
    const fast = await call({ command: "echo hi" });
    const fastShim = runShell(fast.input.command);
    await fastShim.exited;
    await result(fast, { text: fastShim.output(), isError: false });
    const slow = await call({ command: "sleep 1.5", timeout: 1 });
    const slowShim = runShell(slow.input.command);
    await slowShim.exited;
    const handedOff = await result(slow, { text: slowShim.output(), isError: false });
    await sleep(1000);
    assert.equal(handedOff.details.active, true);
    assert.deepEqual(controlFiles(), []);
  });

  it("leaves other tools alone", async () => {
    const { emit, manager } = await setup();
    const event = { type: "tool_call", toolName: "read", toolCallId: "r", input: { path: "x" } };
    await emit("tool_call", event);
    assert.deepEqual(event.input, { path: "x" });
    assert.equal(await emit("tool_result", { ...event, type: "tool_result", content: [], isError: false }), undefined);
    assert.equal(manager.active().length, 0);
  });

  it("replaces the result of a command that finished in the foreground", async () => {
    const { call, result } = await setup();
    const event = await call({ command: "echo hello" });
    const shim = runShell(event.input.command);
    assert.equal(await shim.exited, 0);
    const replaced = await result(event, { text: shim.output(), isError: false, details: { fullOutputPath: "/x" } });
    assert.deepEqual(replaced.content, [{ type: "text", text: "hello" }]);
    assert.equal(replaced.isError, false);
    assert.equal(replaced.details.fullOutputPath, "/x");
    assert.equal(replaced.details.active, false);
    assert.equal(typeof replaced.details.pgid, "number");
  });

  it("flags a nonzero exit as an error, with pi's bash text", async () => {
    const { call, result } = await setup();
    const event = await call({ command: "echo bad >&2; exit 4" });
    const shim = runShell(event.input.command);
    assert.equal(await shim.exited, 4);
    const replaced = await result(event, { text: `${shim.output()}\n\nCommand exited with code 4`, isError: true });
    assert.deepEqual(replaced.content, [{ type: "text", text: "bad\n\nCommand exited with code 4" }]);
    assert.equal(replaced.isError, true);
  });

  it("hands off at the timeout: the follower exits 0, the result is a status report, the process keeps running", async () => {
    const { call, result, manager } = await setup();
    const event = await call({ command: "echo started; sleep 30", timeout: 1 });
    const started = Date.now();
    const shim = runShell(event.input.command);
    assert.equal(await shim.exited, 0);
    const took = Date.now() - started;
    assert.ok(took >= 900 && took < 2000, `took ${took}ms`);
    assert.match(shim.output(), /^started\n\[background-bash\] still running/);
    const replaced = await result(event, { text: shim.output(), isError: false });
    const text = replaced.content[0].text as string;
    assert.match(text, /^Still running after 1s: `echo started; sleep 30`/);
    assert.match(text, /Decide: bash_process wait/);
    assert.equal(replaced.isError, false);
    assert.equal(replaced.details.active, true);
    const [m] = manager.active();
    assert.equal(m.pgid, replaced.details.pgid);
    assert.equal(m.background, true);
    assert.equal(groupAlive(m.pgid), true);
  });

  it("kills the group when the call ends with an error before handoff (Esc)", async () => {
    const { call, result, manager, abort } = await setup();
    const event = await call({ command: "sleep 30" });
    const shim = runShell(event.input.command);
    await sleep(200);
    const [m] = manager.active();
    shim.child.kill("SIGTERM");
    await shim.exited;
    abort.abort();
    const replaced = await result(event, { text: "Command aborted", isError: true });
    assert.equal(replaced.content[0].text, "Command aborted");
    assert.equal(replaced.isError, true);
    assert.equal(m.exited?.killedBy, "abort");
    assert.equal(groupAlive(m.pgid), false);
  });

  it("kills the group when the call ends without running (blocked or aborted before execution)", async () => {
    const { call, emit, manager } = await setup();
    const event = await call({ command: "sleep 30" });
    const [m] = manager.active();
    await emit("tool_execution_end", { type: "tool_execution_end", toolCallId: event.toolCallId, toolName: "bash", result: {}, isError: true });
    assert.equal((await m.exit).killedBy, "abort");
    assert.equal(groupAlive(m.pgid), false);
  });

  it("leaves the call unmodified and notifies when the spawn fails", async () => {
    const { call, notices, manager } = await setup({ initialize: false });
    const event = await call({ command: "echo hi", timeout: 5 });
    assert.deepEqual(event.input, { command: "echo hi", timeout: 5 });
    assert.equal(notices.length, 1);
    assert.match(notices[0], /echo hi/);
    assert.equal(manager.active().length, 0);
  });
});
