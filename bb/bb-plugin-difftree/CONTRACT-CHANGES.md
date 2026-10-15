# Contract changes

`src/contract.ts` is owned by the lead. Builders may only add to it (new fields, schemas or methods) and log each addition here, one line: date, who, what, why.

- 2026-10-07, backend: `branchesResultSchema.message` (optional string) — branches has no outcome field, so a failed listing (no environment, bb error) returns empty lists plus this message instead of an RPC error.
- 2026-10-09, lead: `patchInputSchema.previousPath/changeKind/mergeBaseRef` (optional) and `patchResultSchema.contents` (`fullContentsSchema`, optional) — the patch carries both full file sides so bb's `Diff` can expand the unchanged lines between hunks.
