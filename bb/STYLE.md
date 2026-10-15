# Plugin UI style

One visual language for every bb plugin in this repo, taken from bb's own components and builtin plugins.
Shared primitives live once in `bb/kit/src/`; `bb/kit/sync.sh` copies them into each plugin's `src/kit/`
(each plugin builds alone, so it carries its own copy). Edit `bb/kit/src/`, never a plugin's `src/kit/`, then
run the sync.

The look follows Claude's own panels, kept compact: filled borderless cards for the things you track, plain
words for details, strong colours for the context breakdown, and the density of bb's native Info and Diff
panels the plugins sit beside. The reference pictures are `bb/style-reference/*.png`.
Replaces the flush variant (A) picked from the `prototype/plugin-style` prototype (commit `e5a2f84`); the
token, status, state and dialog rules carried over from it and are revised below where marked.
(Revised: the first Claude-look pass was airy — 16px card padding, 28px rows, three-line agent cards, 10px
bold labels, full-width section lines; this revision tightens spacing without shrinking the type.)

## 0. Density
Compactness comes from spacing, not smaller text: 13px stays the reading size.
| Thing | Height / padding |
|---|---|
| Panel toolbar | `h-9` (36px), buttons `size-6.5` |
| List row (`Row`, `ActionRow`, difftree's tree row) | `h-6` (24px), inset `mx-1.5 rounded-md px-1.5` |
| Dense row (legends, phases, key-value) | `h-5.5` (22px), no hover unless it acts; inset like list rows when some rows act (context legend), else on the `px-3` gutter |
| Card | `px-3 py-2`, `gap-0.5` between lines, `gap-1.5` between cards, header line `h-5` |
| Section label | `pt-3 pb-1` |
| Panel text field (`PanelInput`) | `h-6.5`, borderless `bg-muted/60` |
| Footer | `py-1.5`, `RowButton` (`h-6`); a footer with a `PanelInput` sets its button to `h-6.5` |
(Revised: list rows were `h-7` (28px), then `h-6.5`, both looser than difftree's tree and bb's Info file list at 24px.)
- Prefer one line of details to two: join what belongs together into one `Words` line and let it wrap.
- No `leading-relaxed` in panels; text uses its token line height. Markdown goes through `Prose` (§7).

## 1. Tokens only
- Colors come from host tokens. No palette classes (`amber-500`, `slate-500`…), no `oklch()`, no hex.
- Text tones, strongest to weakest: `text-foreground` → `text-muted-foreground` (secondary text) →
  `text-subtle-foreground` (counts, metadata, hints). Never fade text with opacity (`/70`, `opacity-80`).
- Semantic text: `text-diff-added` for ready/success words, `text-warning-text`, `text-destructive-text`,
  `text-diff-removed` (line counts only). (Revised: success text was `text-success-foreground`, but bb mixes
  that token in oklch with a hueless grey, which lands on hue 70: it renders brown, not green.)
  Links use `LinkButton` (`text-file-accent`); the vendored `variant=link` alone renders near-black.
- Washes: `hover:bg-state-hover`, pressed/open `bg-state-active`, selected `bg-surface-selected`,
  wells `bg-surface-recessed`, error `bg-surface-destructive border-surface-destructive-border`,
  warning `bg-surface-attention` (bb has no attention border token; use `border-transparent`).

## 2. Type scale (bb's, no arbitrary sizes)
| Step | px | Use |
|---|---|---|
| `text-sm` | 13 | row and card titles, body, inputs, panel state messages, markdown |
| `text-xs` | 12 | details, metadata, section labels, menus, notes, buttons |
| `text-2xs` | 10 | tags and count badges only |
- No `text-[10px]`, `text-[11px]`, `text-[13px]`: 13px is `text-sm`; 11px metadata becomes `text-xs`
  `text-subtle-foreground`; 11px tags become `text-2xs`.
- Inside cards the title is `text-sm`, details `text-xs text-muted-foreground`.
- Weights: `font-medium` for panel-level titles (sub-view header) and section labels. Card and row titles are
  regular weight. No hero numbers, no `font-semibold` or `font-bold` outside markdown.
  (Revised: section labels were `text-2xs font-semibold`; they read as tiny bold captions next to bb's own
  `text-sm font-medium` headings.)
- Sentence case everywhere. No `uppercase`, no `tracking-*`.
- `font-mono text-xs` for ids, paths, branches, tool calls, shortcuts. `tabular-nums` on numbers that sit in
  columns or tick live, never on a whole line of words: Inter's tnum also widens hyphens ("general‑purpose").
  Minus is U+2212.

## 3. Panel skeleton
- The host title bar names the panel; a panel never repeats its title.
- Gutter `px-3` everywhere; inset rows reach the same 12px with `mx-1.5 px-1.5`.
- Optional toolbar: `PanelToolbar` (`h-9 border-b border-border-hairline px-1.5`) with `ToolbarButton`s
  (ghost `size-6.5`, icon `size-3.5`, a built-in `Hint` naming it; pressed is the vendored `aria-pressed`
  style, never a `bg-accent` override). Totals that describe the whole panel sit in the toolbar, not in a band
  of their own.
- Body: `PanelBody`. Things you track (agents, workflows, task batches, hand-offs) are `Card`s in a
  `CardStack` (§3a). Plain lists and breakdowns are `Group`s: a section with an optional `SectionLabel` (or a
  `DisclosureHeader` when it collapses), divided from the one above by an inset hairline (`mx-3`).
  (Revised: groups were divided by full-width lines, which cut the panel into bands; bb's Info panel insets
  its separator.)
- Exceptions that stay lists: difftree's file tree (cards waste width and break its keyboard navigation) and
  the worktrees sidebar (§5).
- Optional footer: `PanelFooter` (`border-t border-border-hairline px-3 py-1.5`), buttons `RowButton`.
- Text fields inside panels (filters, a one-line idea) are `PanelInput`: the vendored Input at `h-6.5 text-sm`,
  borderless on `bg-muted/60`, `hover:bg-muted`, outlined only while focused, optional leading icon. Dialog
  fields stay §9. (Revised: each plugin built its own field, three looks in four plugins.)
- Sub-view (subagents transcript/workflow): `SubViewHeader` with a back button and `text-sm font-medium` title.

## 3a. Cards (`bb/style-reference/workflow-card.png`)
- `CardStack`: `flex flex-col gap-1.5 px-3 py-2`. `Card`: `<article aria-label>`, `rounded-lg bg-muted/40 px-3
  py-2 text-xs`, lines `gap-0.5`, no border, no shadow; `interactive` adds `hover:bg-muted`. Cards never
  nest. (Revised: was `rounded-xl px-4 py-3 gap-1` inside `gap-2 p-3`; hover was `bg-muted/70`, barely
  visible in dark.)
- `CardHeader`: one `h-5` line: title (`text-sm text-foreground`, truncates) with the duration or count on the
  right in `text-xs tabular-nums text-muted-foreground`, or a `RowButton` when the card has one main action;
  the button overhangs the line rather than making cards with an action taller.
- Then one `Words` line of details as plain words with `gap-x-2.5` between them ("Workflow  Completed  14
  agents  1.2M tokens"); each word stays whole and the line wraps between words. No `·`, no leading status
  icon; the status is a word, toned per §6.
- Then an optional `CardText` description in `text-muted-foreground`, wrapping, clamped to two lines.
- Then optional `CardSection`s ("Phases", "Agents"): a `SectionLabel` and its rows. A phase row is name,
  `5/5`, chevron, with `Ticks` under it: one `size-2 rounded-xs` square per agent, coloured by its status.
  When phases carry no agent mapping (pi-subagents: nothing on disk says which phase a child ran in), the card
  shows the phase titles as one muted trail joined by `ChevronRight` (`size-3 text-subtle-foreground`) and one
  `Ticks` set for all agents on the `Words` line after "n/m agents".
- Progress inside a card ("2 of 5 done") is always `Ticks`, finished items greyed; `Meter` is for quantities
  such as the context window.
- A card that opens a sub-view has a `RowOpen` title (its hit area covers the card) and `interactive`.

## 4. Section label
`SectionLabel`: `px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground`, sentence case, optional
right-aligned `text-xs font-normal tabular-nums text-subtle-foreground` aside. `inset={false}` inside a card.
`CollapsibleLabel` is the same with a `size-3` chevron right after the text ("Done ›", "Ran 12 commands ›"),
so collapsible and plain labels share a left edge; `DisclosureHeader` is a section title with its aside and a
trailing chevron ("Context window  197.1k / 1M (20%) ⌄"). Leading chevrons belong to tree and breakdown rows
only. Section labels are never status-toned; the rows' dots carry the status.
(Revised: `CollapsibleLabel` led with its chevron, pushing "Done" off the edge its siblings share.)

## 5. Rows
- `Row`: `mx-1.5 h-6 rounded-md px-1.5 text-sm`, with `hover:bg-state-hover` only when the row acts (it has an
  `onClick` or actions), instant hover. Leading glyph `size-3.5` or a `size-1.5` dot; title `min-w-0 flex-1
  truncate`; trailing meta `text-xs tabular-nums text-subtle-foreground`. `muted` rows (finished, out of
  context) are `text-subtle-foreground`. (Revised: rows were edge-to-edge `h-7 px-3` bands; inset rounded rows
  match bb's sidebar and Claude's lists.)
- `inset={false}` for a row inside a card: `-mx-1.5 px-1.5`, so the hover wash bleeds just past the text.
- Row actions replace the trailing meta on hover/focus (always visible on coarse pointers): `RowIconButton`
  (ghost `size-5.5`), `RowMoreMenu` (`MoreHorizontal`), `RowButton` (outline `text-xs`, `h-5.5` inside a row;
  the vendored `size=sm` is 32px and does not fit a 24px row). Meta and actions share one grid cell, so the
  slot is as wide as the wider of the two and actions never cover the title. `Trailing reveal="hover"` keeps
  the meta on keyboard focus where the focus ring already marks the row (difftree).
- No dividers between rows; groups are separated by the inset hairline.
- Exception: the worktrees sidebar keeps bb's sidebar row style (inset `rounded-md` rows, `px-2`,
  `hover:bg-sidebar-accent`, `--bb-sidebar-row-height`), because it replaces bb's own list and must match it.

## 6. Status vocabulary (one map, every plugin: `STATUS` in the kit)
| State | Glyph | Text tone | Dot |
|---|---|---|---|
| running | `Loading` spin | `text-muted-foreground` | `bg-file-accent` |
| ready | `Circle` | `text-diff-added` | `bg-success` |
| done | `CircleCheck` | `text-muted-foreground` | `bg-subtle-foreground` |
| warning (needs a look, dirty, no report) | `AlertTriangle` | `text-warning-text` | `bg-warning` |
| failed | `CircleX` | `text-destructive-text` | `bg-destructive` |
| idle (blocked, unknown) | `CircleQuestion` | `text-subtle-foreground` | hollow `border border-subtle-foreground` |
- Dots are `size-1.5 rounded-full`. Finished work recedes (done is muted); actionable work (ready) is green.
- A running `StatusWord` always carries its spinner (`size-3`), even with `glyph={false}`: running and done
  share a tone, so the word alone does not tell them apart. (Revised: "Running" was a bare muted word.)
- Spinners always carry `motion-reduce:animate-none`; nothing pulses.

## 7. Small parts
- `Spinner`: `Loading` `size-3.5 animate-spin`, one component.
- `Tag`: `rounded-sm bg-foreground/7 px-1.5 py-0.5 text-2xs leading-none text-muted-foreground`, no border
  (counts, blocker chips, ticket types, "claimed"); a translucent fill so the chip still shows on a hovered
  row. (Revised: had a border, which read as boxy next to bb's borderless count badges.)
- `HeaderPill`: ghost `Button size=sm` `h-7 gap-1.5 px-2 text-xs tabular-nums`, icon `size-3.5`. Used for the
  subagents pill and the tasks button. The context ring keeps its rounded-full composer shape because it
  stands in for bb's native ring.
- `Meter`: `role="progressbar"`, `h-1` track (`size="lg"` is `h-2`), also for the context total (no hero
  gauge; the context panel opens with a `DisclosureHeader` "Context window  197.1k / 1M (20%)" over a thin
  Meter). (Revised: was `h-1.5`.)
- `CodeWell`: `rounded-md bg-surface-recessed px-2.5 py-2 font-mono text-xs leading-normal`.
- `Prose`: bb's `Markdown` at `text-sm`, headings at body size in `font-semibold`, paragraph and
  list gaps of 6px. `size="xs"` sets everything at `text-xs` for markdown inside wells and cards.
  (Revised: bare `Markdown` rendered `text-base` headings and `leading-relaxed` body inside 13px panels.)
- Buttons are always the vendored `Button` (or a kit wrapper of it). No hand-rolled `<button class=…>` chrome.
  Inside panels, buttons are `RowButton`-sized (`h-6`, `text-xs`); `size=sm` (32px) is for dialogs only.
- Hover hints use `Hint` (a tooltip), not `title` on buttons; disabled controls get their reason in a `Hint`.
- Token counts go through the kit `formatTokens`: `916`, `4.9k`, `151.3k`, `1M`, `1.3M`, as Claude shows them.
  Line counts and other plain counts group thousands (`+3,228`). (Revised: context rounded to whole k with a
  lowercase `m` while subagents kept a decimal, so "1m" and "1.2M" sat side by side.)
- Context breakdown (`bb/style-reference/context.png`): a thin `Meter` across the top; then one dense row
  (`h-5.5`) per category: `Swatch` (`size-2.5 rounded-xs`), name in `text-sm text-foreground`, tokens
  right-aligned in `text-xs text-muted-foreground`, share right-aligned in `text-xs text-foreground` (`—` when
  it has no share). No lines between rows. A row that folds out shows its chevron in a leading slot before the
  swatch, so names stay aligned. Groups that fold ("MCP tools") use a leading chevron and show an item count
  instead of a share. (Revised: rows were `h-7` with `size-3` swatches and the chevron trailing the name.)
- Context fills: the big categories get strong, distinct theme colours (`bg-file-accent`, `bg-warning`,
  `bg-success`, `bg-attention`, `bg-pr-merged`); their paired lighter categories (tool calls, thinking,
  summaries) are `/70` of the pair; system-type categories are grey steps (`bg-foreground/55`, `/40`, `/30`),
  the buffer is `bg-foreground/20`, free space `bg-muted`. (Revised: pairs were `/50`, which turned murky on the
  dark background, and all system greys were `/45`.) Host tokens only, so light and dark both work. Every
  category the user can tell apart today stays distinguishable (tool definitions ≠ tool results). Nothing
  that is not an error uses a red (`bg-diff-removed`, `bg-destructive`).

## 8. States
- `PanelState` (loading / empty / unavailable / error), centred:
  `flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted-foreground`. Loading leads with
  the Spinner; error text is `text-destructive-text` with a `RowButton` Retry; unavailable has a
  `font-medium text-foreground` title.
- `InlineNote` inside a list or popover: `px-3 py-1.5 text-xs text-muted-foreground`.
- `Callout tone="error"` for an error with stale data kept (with `LinkButton` Retry); `Callout tone="warning"`
  for warnings, leading `AlertTriangle`.
- The worktrees sidebar keeps sidebar density: `px-2 py-1.5 text-xs` notes, no centring.

## 9. Dialogs, menus, settings
- Vendored Dialog, AlertDialog, Command and menus are used as bb ships them, even where their chrome breaks
  §2 (`text-base tracking-tight` titles, faded close buttons). Re-vendor, don't edit.
- Widths `sm:max-w-md` (confirm), `sm:max-w-2xl` (settings), `sm:max-w-3xl` (composer dialogs).
  Footer: ghost Cancel + default/destructive `size=sm`.
- Fields: Label `text-xs font-medium`, Input `h-8 text-sm` (`font-mono` for refs, paths, commands),
  placeholder `text-subtle-foreground` (the vendored muted placeholder reads as a typed value),
  hint `text-xs text-subtle-foreground`, error `text-xs text-destructive-text`.
- Menus: vendored only (`RowMenu` in the kit); icons on every item or none within one menu.
