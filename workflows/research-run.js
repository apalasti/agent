export const meta = {
  name: 'research-run',
  description: 'Research every pending question of a wayfinder map in rounds, follow the new questions the findings raise in waves, then record it all on the map in one write',
  whenToUse: 'A wayfinder map has open research tickets without findings',
  phases: [
    { title: 'Read', detail: 'rounds per question until no gap is left that reading can close' },
    { title: 'Critique', detail: 'one critic checks each claim against its source' },
    { title: 'Conclude', detail: 'answer the critic, write the answer and the sorted open gaps' },
    { title: 'Triage', detail: 'keep the follow-up questions worth a ticket' },
    { title: 'Record', detail: 'one writer updates tickets and the map' },
  ],
}

const effortDir = args.effortDir
const mapPath = `${effortDir}/MAP.md`
const maxRounds = args.maxRounds ?? 2
const maxWaves = args.maxWaves ?? 3
const maxNotes = args.maxNotes ?? 12
const MEDIUM = 'general-purpose-medium'
const LIGHT = 'general-purpose-light'

const GAP_KINDS = ['reading', 'new-question', 'experiment', 'user', 'unknown']

const GAPS = {
  type: 'object',
  properties: {
    gaps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          gap: { type: 'string' },
          kind: { type: 'string', enum: GAP_KINDS },
          informs: { type: 'string' },
        },
        required: ['gap', 'kind'],
      },
    },
  },
  required: ['gaps'],
}

const PROBLEMS = {
  type: 'object',
  properties: {
    problems: {
      type: 'array',
      items: {
        type: 'object',
        properties: { claim: { type: 'string' }, issue: { type: 'string' } },
        required: ['claim', 'issue'],
      },
    },
  },
  required: ['problems'],
}

const CONCLUSION = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    gaps: GAPS.properties.gaps,
  },
  required: ['answer', 'gaps'],
}

const TRIAGE = {
  type: 'object',
  properties: {
    accepted: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          title: { type: 'string' },
          slug: { type: 'string' },
          informs: { type: 'string' },
          parent: { type: 'string' },
        },
        required: ['question', 'title', 'slug', 'informs', 'parent'],
      },
    },
    dropped: { type: 'array', items: { type: 'string' } },
  },
  required: ['accepted', 'dropped'],
}

const RECORDED = {
  type: 'object',
  properties: {
    created: { type: 'array', items: { type: 'string' } },
    closed: { type: 'array', items: { type: 'string' } },
    fog: { type: 'array', items: { type: 'string' } },
    premisesContradicted: { type: 'array', items: { type: 'string' } },
  },
  required: ['created', 'closed', 'fog', 'premisesContradicted'],
}

const ORIENT = `This is research for a wayfinder map at ${mapPath}. Read its Destination and Approach first: the research serves that destination, and its premises are what a finding may contradict.`

const SOURCES = `Investigate against primary sources (official docs, source code, specs, first-party write-ups, the papers themselves), not secondary write-ups of them. Follow each claim back to the source that owns it. Label every claim: [indep] checked by someone outside the source's author, [first-party] the author says so of itself, [artifact] you read the code, prompt or data yourself, [inference] your own reasoning. Cite each claim's source by number in a Sources list.`

const GAP_RULES = `Sort every gap by what would close it:
- "reading": more reading on THIS question would close it
- "new-question": a different question, needed by a decision other than this one; "informs" names that decision
- "experiment": only running something would answer it; "informs" names the map ticket or Not-yet-specified patch whose decision needs it, or is empty when none does
- "user": only the user's preference or knowledge answers it; "informs" as for "experiment"
- "unknown": nobody has published it, and nothing above would close it
Before filling "informs", list ${effortDir}/tickets/ and read the map's "## Not yet specified"; name only a ticket or patch you found there.`

function notePath(q) {
  return `${effortDir}/research/${q.slug}.md`
}

async function research(q) {
  const note = notePath(q)
  let previous = ''
  for (let round = 1; round <= maxRounds; round++) {
    const brief =
      round === 1
        ? `Research this question and write the findings to ${note} (create directories as needed):\n\n${q.question}`
        : `${note} holds the findings so far on this question:\n\n${q.question}\n\nRead it, then close these gaps and update the note in place, keeping what still holds:\n${previous}`
    const read = await agent(
      `${ORIENT}\n\n${brief}\n\n${SOURCES}\n\nWrite only ${note}. Then return every gap still open, sorted.\n\n${GAP_RULES}`,
      { label: `read:${q.slug}:r${round}`, phase: 'Read', schema: GAPS, agentType: MEDIUM },
    )
    if (!read) return null
    const reading = read.gaps.filter(g => g.kind === 'reading').map(g => g.gap)
    const next = reading.map(g => `- ${g}`).join('\n')
    if (reading.length === 0 || next === previous) break
    previous = next
  }

  const critique = await agent(
    `Read ${note}. For every claim, open the source it cites and check that the source says it, at the strength the label gives. Report only claims that the source does not support, or supports more weakly than the label says. Do not judge whether the answer is good. Do not modify any file.`,
    { label: `critic:${q.slug}`, phase: 'Critique', schema: PROBLEMS, agentType: LIGHT },
  )
  const problems = critique?.problems ?? []

  return agent(
    `${ORIENT}\n\n${note} holds the findings on this question:\n\n${q.question}\n\n${
      problems.length
        ? `A critic flagged the claims below. It is sometimes wrong: re-check each against its source, fix the note where it was right, and leave the rest.\n${problems.map(p => `- "${p.claim}": ${p.issue}`).join('\n')}\n\n`
        : ''
    }Then end the note with two sections:
- "## Answer": the answer to the question, not a summary of the reading, short enough to act on without the rest of the note. Keep each claim's label.
- "## Open gaps": every gap still open, each with its kind.

Return the same answer text, and the open gaps.

${GAP_RULES}

Write only ${note}.`,
    { label: `conclude:${q.slug}`, phase: 'Conclude', schema: CONCLUSION, agentType: MEDIUM },
  )
}

const done = []
let wave = args.tickets.map(t => ({ ...t, parent: null }))
let capped = false

for (let w = 1; w <= maxWaves && wave.length > 0; w++) {
  phase('Read')
  log(`wave ${w}: ${wave.length} questions`)
  const results = await pipeline(wave, q => research(q))
  wave.forEach((q, i) => done.push({ ...q, result: results[i] }))

  const proposals = wave.flatMap((q, i) =>
    (results[i]?.gaps ?? [])
      .filter(g => g.kind === 'new-question')
      .map(g => ({ from: q.slug, gap: g.gap, informs: g.informs ?? '' })),
  )
  const room = maxNotes - done.length
  if (proposals.length === 0) break
  if (w === maxWaves || room <= 0) {
    capped = true
    break
  }

  phase('Triage')
  const triage = await agent(
    `${ORIENT} Also list ${effortDir}/tickets/ and read the title and Question of every ticket.

Research raised these new questions:
${proposals.map(p => `- from ${p.from}: ${p.gap} (informs: ${p.informs || 'not named'})`).join('\n')}

Questions already researched in this run:
${done.map(d => `- ${d.slug}: ${d.question}`).join('\n')}

Keep a question only if all hold:
- it names a decision on this map, open or foggy, that its answer would change
- it is inside the map's Destination
- no ticket and no question above already asks it; merge near-duplicates into one

For each kept question give a self-contained question, a title "Research note: <topic>", a short kebab-case slug unused under ${effortDir}/research/, the decision it informs, and the slug it came from as "parent". List each dropped question with one line on why. Do not modify any file.`,
    { label: `triage:w${w}`, phase: 'Triage', schema: TRIAGE, agentType: MEDIUM },
  )
  const taken = new Set(done.map(d => d.slug))
  const accepted = (triage?.accepted ?? []).filter(a => !taken.has(a.slug))
  if (accepted.length > room) capped = true
  wave = accepted.slice(0, room).map(a => ({ number: null, ...a }))
}

phase('Record')
const recorded = await agent(
  `You are the only writer of the wayfinder map at ${mapPath} for this run. Read ${mapPath} and ${effortDir}/tickets/ first; other sessions may have changed them since the run began.

These questions were researched:
${done
  .map(d => `- ${d.number ? `ticket ${d.number} (exists)` : `NEW, parent ${d.parent}, informs: ${d.informs}`}; title: ${d.title}; slug: ${d.slug}; note: research/${d.slug}.md
  question: ${d.question}
  ${d.result ? `answer: ${d.result.answer}\n  open gaps: ${JSON.stringify(d.result.gaps)}` : 'FAILED: no findings; leave this ticket open and unchanged'}`)
  .join('\n')}

For each question with an answer:
1. Existing ticket: write the answer into "## Resolution", link the note from "## Assets" if it is not linked, set "status: closed".
2. New: create ${effortDir}/tickets/<NN>-<slug>.md numbered after the highest existing number, with frontmatter "type: research", "status: closed", "blocked-by: []", then "# <title>", "## Question", "## Assets" linking the note, "## Resolution" holding the answer. Under the Question add one line naming the ticket it came from and the decision it informs.
3. Append one line to the map's "## Findings" (create the section before "## Not yet specified" if it is missing): "- [<title>](tickets/<NN>-<slug>.md): <one-line gist of the answer>". Gist it; never restate the answer.
4. Open gaps of kind "user" or "experiment" with a non-empty "informs": add each to "## Not yet specified" as one line naming the ticket it came from and the decision it informs, unless the map already covers it. Drop those whose "informs" is empty.
5. If an answer contradicts a premise under the map's "## Approach", do not edit the Approach. Report the premise and the finding.

Refer to tickets by title in everything you write. Change nothing else. Return the titles you created and closed, the fog lines you added, and any contradicted premises.`,
  { label: 'record', phase: 'Record', schema: RECORDED, agentType: MEDIUM },
)

return {
  researched: done.map(d => ({ slug: d.slug, ok: Boolean(d.result) })),
  capped,
  recorded,
}
