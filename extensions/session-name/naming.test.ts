import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULTS, parseTitle } from "./naming.ts";

describe("parseTitle", () => {
  it("takes the title when the model goes on to answer the session", () => {
    const raw = [
      "Title: Finding Slow Fixtures in pytest",
      "",
      "Run pytest with the `--durations` flag to rank your setup and teardown phases by time.",
      "- No other conflicts",
    ].join("\n");
    assert.equal(parseTitle(raw, DEFAULTS), "Finding Slow Fixtures in pytest");
  });

  it("takes a bare first-line title followed by a short continuation", () => {
    const raw = "Fix ferry labels and delay accounting\n\nRunning the test suite now";
    assert.equal(parseTitle(raw, DEFAULTS), "Fix ferry labels and delay accounting");
  });

  it("still takes a lone title", () => {
    assert.equal(parseTitle("Restore shortlist UI code", DEFAULTS), "Restore shortlist UI code");
  });

  it("still skips narration that precedes the title", () => {
    const raw = "Okay, the user wants a title for the session.\nRestore shortlist UI code";
    assert.equal(parseTitle(raw, DEFAULTS), "Restore shortlist UI code");
  });

  it("cuts an overlong title at a word boundary instead of discarding it", () => {
    const raw =
      "Refactor internationalization infrastructure configuration for authentication middleware deserialization handlers";
    const title = parseTitle(raw, DEFAULTS);
    assert.equal(title, "Refactor internationalization infrastructure configuration for authentication");
    assert.ok(title!.length <= DEFAULTS.maxLength);
  });

  it("cuts a title with too many words to the word limit instead of discarding it", () => {
    const raw = "Fix the flaky retry logic in the backfill job after the migration";
    assert.equal(parseTitle(raw, DEFAULTS), "Fix the flaky retry logic in the backfill");
  });

  it("still rejects a single word", () => {
    assert.equal(parseTitle("Debugging", DEFAULTS), null);
  });
});
