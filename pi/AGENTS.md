# Global instructions

## Comments in code

Default to no comments: names, types and small functions carry the meaning. Write one only when a reader would otherwise believe something false:

- a constraint from outside the code (protocol quirk, API limit, upstream bug)
- an invariant a later edit would silently break
- a deliberate choice that looks wrong until you know why

Never restate the code, label sections, narrate steps, or mention the task, ticket or agent that produced it. Keep a comment or docstring to one line, about the code as it stands. Before keeping a comment that claims something is load-bearing, remove that thing and confirm something breaks. Leave existing comments alone unless they became wrong.

## Talking to me

Write in ASD-STE100 Simplified Technical English: short sentences, one idea each, common words, active voice. Give a little context first, so I can see where you have got to. Use the ubiquitous language from `GLOSSARY.md` (follow `GLOSSARY-MAP.md` to the right one if the repo has more than one).
