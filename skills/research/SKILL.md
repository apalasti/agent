---
name: research
description: Investigate a question against primary sources and capture the findings as a Markdown note. Use when the user wants a question researched, or reading delegated to a background agent.
---

Spin up a **background agent** to do the research, so you keep working while it reads.

Its job:

1. Investigate the question against **primary sources** (official docs, source code, specs, first-party APIs), not a secondary write-up of them. Follow every claim back to the source that owns it.
2. Write the findings to a single Markdown file, citing each claim's source.
3. Save it where the repo already keeps such notes; match the existing convention, and if there is none, put it somewhere sensible and say where.
4. Read in rounds: after each pass, list the gaps still open and follow the ones more reading could close, until a round leaves none or 2 rounds pass. End the note with the answer and the gaps still open.

Inside a wayfinder map, don't spin up the agent yourself: start the `research-run` workflow, which does this per question, checks each claim with a critic, follows the new questions the findings raise, and records the results on the map.
