---
name: pr
description: "Pull requests: write the description from the branch's diff. Use when the user wants a PR raised or a PR body written."
metadata:
  credits:
    skill: show-me
    author: Dex Horthy
    organisation: Humanlayer
    url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
---

Write the PR description for the branch checked out right now. The target is the repository's default branch unless the user names another.

## 1. Read the diff

```bash
git fetch <remote>
git merge-base HEAD <remote>/<target>
git diff --stat <base>...HEAD
git log --oneline <base>..HEAD
git diff <base>...HEAD
```

The diff is the source; commit messages are a hint. Read a large diff in slices by area, and follow into surrounding code wherever the diff alone does not explain a call. The step is done when you can say:

- **What** the change enables, in one sentence of user or operator terms.
- **How** it is built: which component owns the new logic, what flows where, what was added, changed or deleted.
- **Proof** that it works: a test run, command output, or screenshot you can show.

When the diff does not explain a choice, ask the user rather than inventing a rationale.

## 2. Write the description

```markdown
<One paragraph: what this enables and the approach taken.>

## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

Closes #<issue>
```

- Explain **why** the code is shaped this way; the diff already shows what it says.
- Use the user's domain language from `GLOSSARY.md`.
- Name symbols and paths as anchors a reviewer can jump to, and grep each one in the diff before writing it.
- Write "None." under Evidence when there is nothing to show, as in a pure refactor.
- End with `Closes #<n>` when the user gave an issue, `Refs #<n>` when the PR only partly addresses it, and nothing when they gave none.

Title: a short imperative summary of the change.

Show the title and description to the user and wait for an explicit go-ahead before opening or updating the PR.

## Summary visuals

Pick the smallest view that makes the key point clear.

- Show logic or an algorithm as pseudocode:

```text
on(save)
  if content is unchanged
    return cached result
  write new content
  return fresh result
```

- Show runtime control flow as a call tree:

```text
submitForm
  createSession
    persistPrompt
    launchAgent
  navigateToSession
```

- Show UI structure as a component tree, including state and module boundaries that matter:

```text
<SessionPage> (apps/example/src/routes/session.tsx)
  useSessionEvents()
  <SessionToolbar>
    <RunSkillButton> (packages/ui)
```

- Show file responsibility or a broad refactor as a shallow file tree:

```text
src/
├── commands/       # parses user actions
├── sessions/       # owns session state
└── transport/      # sends API requests
```

- Show component interaction, control flow, or data flow with Mermaid:

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Daemon
    User->>UI: choose command
    UI->>Daemon: send expanded prompt
    Daemon-->>UI: stream result
```

- Use `diff` when the point is what changes and the surrounding shape already exists. Match the diff shape to the topic.

For a component change:

```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
```

For a file-layout change:

```diff
 src/
 ├── commands/
+│   └── show-me.ts       # expands the slash command
 ├── sessions/
-└── transport.ts
+└── transport/
+    ├── client.ts
+    └── stream.ts
```

For a call-tree or call-stack change:

```diff
 submitForm
   createSession
     persistPrompt
+    expandSkillMention
     launchAgent
-  navigateToSession
+  navigateToSession
+    subscribeToEvents
```

For a state or control-flow change:

```diff
 on(save)
-  write content
+  if content is unchanged
+    return cached result
+  write new content
+  invalidate cache
```

- Show the whole block when most of it is new, when omitted context would hide ownership or order, or when the user needs a copyable target shape:

```ts
function expandSkill(command: string): string {
  const skillName = command.slice(1);
  return `use the ${skillName} skill`;
}
```

Place each visual next to the short text it supports, and keep only the calls, files, props, states and boundaries needed to make the point. One or two visuals is usual; more overwhelms the reviewer.

## Evidence

Concrete proof the change works, shown as before and after. Screenshots are best when the change is visual and the environment can take them. Otherwise show real test results or console output: the exact test that failed before and passes now.
