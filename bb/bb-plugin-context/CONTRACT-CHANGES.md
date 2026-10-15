# Contract changes

Append-only log. Each entry: date, who (backend/frontend), what was added to `src/contract.ts`, and why.

- 2026-10-07, backend: `turnSchema.notEditableReason` (optional nullable string). bb only lets
  `threads.editMessage` edit requests with `initiator: "user"`, no `senderThreadId`, and a
  `new-turn`/`thread-start` target ("The selected request is not an editable user turn"
  otherwise), so messages sent by agents or other threads are not editable even when the
  thread is idle. The field says which reason applies: "Sent by another thread or an agent"
  or "The thread is running".
- 2026-10-11, backend: `categorySchema.entries[].count` (int). `children` is capped at 10, so a
  grouped entry had no way to say how many items it held other than a `74×` written into
  `detail`; the panel showed that next to a share column reading `10`. `count` is the full number
  of items (1 for an ungrouped entry), `detail` no longer carries the `N×`, and the panel shows
  `count` in the right column with "N more" under the folded-out children.
