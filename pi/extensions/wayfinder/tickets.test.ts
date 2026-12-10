import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { buildPicker, findEfforts } from "./tickets.ts";

const FILES: Record<string, string> = {
  ".scratch/search/map.md": "# Search\n",
  ".scratch/search/wayfinder/01-index.md": "# Which index backs search\n\nType: research\nStatus: resolved\n\n## Question\n",
  ".scratch/search/wayfinder/02-api.md": "# Search API shape\n\nType: seam\nBlocked by: 01\n\n## Question\nStatus: resolved\n",
  ".scratch/search/wayfinder/03-ranking.md": "# Ranking rules\n\nType: grilling\nBlocked by: 02\n\n## Question\n",
  ".scratch/search/wayfinder/04-vendor.md": "# Vendor pricing\n\nType: research\n\n## Question\n",
  ".scratch/search/wayfinder/05-ui.md": "# Results page\n\nType: prototype\nStatus: claimed\n\n## Question\n",
  ".scratch/search/wayfinder/06-voice.md": "# Voice input\n\nType: grilling\nStatus: closed\n\n## Question\n",
  ".scratch/search/wayfinder/07-filters.md": "# Filters\n\nType: grilling\nStatus: closed\nBlocked by: 05\n\n## Question\n",
  ".scratch/done/map.md": "# Done\n",
  ".scratch/done/wayfinder/01-only.md": "# Only question\n\nType: grilling\nStatus: resolved\n",
  ".scratch/pi-effort/MAP.md": "# pi map\n",
  ".scratch/pi-effort/wayfinder/01-old.md": "# Old format\n",
  ".scratch/notes/map.md": "# Notes\n",
  ".scratch/notes/wayfinder/01-plan.md": "# The plan\n\nType: task\nStatus: resolved\n",
  ".scratch/notes/wayfinder/01-review.md": "# Review of ticket 01\n\nA critic's notes.\n",
  ".scratch/notes/wayfinder/02-use.md": "# Uses the plan\n\nType: grilling\nBlocked by: 01\n",
  ".scratch/notes/wayfinder/03-ci.md": "# CI\n\nType: grilling\nStatus: resolved\n",
  ".scratch/notes/wayfinder/03-scope.md": "# Scope\n\nType: grilling\nStatus: claimed\n",
  ".scratch/notes/wayfinder/04-tables.md": "# Tables\n\nType: seam\nBlocked by: 03\n",
  ".scratch/bug-hunt/map.md": "# Bug hunt map\n\n## Intent\n",
  ".scratch/bug-hunt/candidates.md": "# Candidates\n",
};

describe("wayfinder picker", () => {
  let root = "";
  before(() => {
    root = mkdtempSync(join(tmpdir(), "wayfinder-"));
    for (const [path, content] of Object.entries(FILES)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }
  });
  after(() => rmSync(root, { recursive: true, force: true }));
  const effortsExcept = (slug: string) => findEfforts(root).filter((e) => e.slug !== slug);

  it("lists the frontier per effort, hides blocked tickets and fills skill prompts", () => {
    const { choices, blocked } = buildPicker(effortsExcept("notes"), "");
    assert.equal(blocked, 1);
    assert.deepEqual(
      choices.map((c) => [c.label, c.prompt]),
      [
        ["done / Hand off to /skill:to-spec", "/skill:to-spec .scratch/done/map.md"],
        ["search / #2 seam: Search API shape", "/skill:wayfinder .scratch/search/map.md, ticket .scratch/search/wayfinder/02-api.md"],
        [
          "search / #4 research question, run together",
          "/skill:wayfinder .scratch/search/map.md, research ticket .scratch/search/wayfinder/04-vendor.md: resolve each with its own research subagent, in parallel.",
        ],
        [
          "search / #5 prototype, claimed: Results page",
          "/skill:wayfinder .scratch/search/map.md, ticket .scratch/search/wayfinder/05-ui.md",
        ],
        ["Chart a new map", "/skill:wayfinder "],
      ],
    );
  });

  it("ignores a note file that shares a resolved ticket's number", () => {
    const efforts = findEfforts(root).filter((e) => e.slug === "notes");
    const { choices, blocked } = buildPicker(efforts, "");
    assert.equal(blocked, 1);
    assert.deepEqual(
      choices.map((c) => c.label),
      ["notes / #2 grilling: Uses the plan", "notes / #3 grilling, claimed: Scope", "Chart a new map"],
    );
  });

  it("appends arguments as extra instructions, or uses them as the idea for a new map", () => {
    const { choices } = buildPicker(findEfforts(root), "keep it short");
    assert.equal(choices[0]?.prompt, "/skill:to-spec .scratch/done/map.md\n\nkeep it short");
    assert.equal(choices.at(-1)?.prompt, "/skill:wayfinder keep it short");
  });
});
