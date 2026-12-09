import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { OutputTail } from "./output-tail.ts";

describe("OutputTail", () => {
  it("returns the last n lines without a trailing newline", () => {
    const tail = new OutputTail();
    tail.append(Buffer.from("one\ntwo\n"));
    tail.append(Buffer.from("three\nfour\n"));
    assert.equal(tail.lines(2), "three\nfour");
    assert.equal(tail.lines(10), "one\ntwo\nthree\nfour");
  });

  it("is empty before any output", () => {
    assert.equal(new OutputTail().lines(15), "");
    assert.equal(new OutputTail().bytes, 0);
  });

  it("joins a multi-byte character split across chunks", () => {
    const tail = new OutputTail();
    const euro = Buffer.from("€\n");
    tail.append(euro.subarray(0, 1));
    tail.append(euro.subarray(1));
    assert.equal(tail.lines(1), "€");
  });

  it("strips terminal escapes", () => {
    const tail = new OutputTail();
    tail.append(Buffer.from("\x1b[32mPASS\x1b[0m ok\n"));
    assert.equal(tail.lines(1), "PASS ok");
  });

  it("keeps the newest text when bounded, counting every byte", () => {
    const tail = new OutputTail();
    const line = `${"x".repeat(99)}\n`;
    for (let i = 0; i < 2000; i++) tail.append(Buffer.from(line));
    tail.append(Buffer.from("last\n"));
    assert.equal(tail.bytes, 2000 * 100 + 5);
    assert.ok(tail.lines(Number.MAX_SAFE_INTEGER).length <= 64 * 1024);
    assert.equal(tail.lines(1), "last");
  });

  it("counts bytes appended since a point in time", () => {
    const tail = new OutputTail();
    tail.append(Buffer.from("aaaa"), 1_000);
    tail.append(Buffer.from("bb"), 50_000);
    tail.append(Buffer.from("c"), 70_000);
    assert.equal(tail.bytesSince(10_000), 3);
    assert.equal(tail.bytesSince(60_000), 1);
    assert.equal(tail.bytesSince(0), 7);
    assert.equal(tail.bytesSince(80_000), 0);
  });
});
