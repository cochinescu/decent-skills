export const meta = {
  name: 'audit',
  description: 'Audit the latest changes of a repo: three reviewers find, then their major and medium findings are checked against the code',
  whenToUse: 'Run by the audit skill (SKILL.md next to this file), which works out the scope and writes the report.',
  phases: [
    { title: 'Find', detail: 'one reviewer per lens, for every chunk of the range' },
    { title: 'Check', detail: 'try to refute each major and medium finding' },
  ],
}

// args: { repo: absolute path, scope: text (commit list + the exact git commands that
// show the changes), chunks?: [{ name, paths: [..] }] (omit for one pass; one entry per chunk
// when the range was split: every chunk gets all three reviewers), notes?: text }
const repo = args.repo
const scope = args.scope
const notes = args.notes || ''
const chunks = args.chunks && args.chunks.length ? args.chunks : [{ name: '', paths: [] }]

const LENSES = [
  {
    key: 'correctness',
    brief: 'Logic bugs and regressions: wrong conditions, broken callers of something that changed, errors not handled on a realistic path, races, data loss, cases the change newly gets wrong. Read the callers and callees of what changed, not only the diff.',
  },
  {
    key: 'safety',
    brief: 'Security and data safety: secrets or credentials in the changes, auth or permission gaps, injection, unsafe deletes or overwrites, personal data exposed, risky dependency or config changes. Also hygiene: debug leftovers, accidental files (build output, local config, large binaries), anything committed or pushed that should not be.',
  },
  {
    key: 'completeness',
    brief: 'Does each commit do what its message says, all of it? Half-finished changes, a changed interface whose users were not updated, a missing migration or config, docs or STATUS/TODO/README the change made wrong, tests that now assert the wrong thing, TODOs the change introduced. Also the state of the work: uncommitted or unpushed changes at risk, a commit pushed in a broken intermediate state.',
  },
]

const RULES = `Rules:
- Read-only. Use \`git -C ${repo} ...\` and file reads. Change nothing: no edits, no new files, no commit, no fetch, pull or push, no installs.
- Do not run test suites, builds or linters. Run one quick non-mutating command only when it is the cheapest way to settle one specific finding.
- Audit the changes, not the codebase: read surrounding code only as far as needed to judge a change. A problem older than the audited range is out of scope unless the change makes it worse.
- Report only what you can point to: file and line (and the commit when it matters), with the evidence. Paths relative to the repo root. Two or three sentences per field. No style preferences, no "might be a problem", no praise.
- Severity. major: breaks something people or production depend on, loses data, opens a security hole, leaks a secret, or a pushed commit that does not do what it says in a way that matters. medium: a real defect or risk with limited reach, or one that will bite later. minor: a small cleanup or inconsistency worth one line.`

const FINDINGS = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['major', 'medium', 'minor'] },
          title: { type: 'string' },
          where: { type: 'string', description: 'file:line, plus the commit sha when it matters' },
          problem: { type: 'string', description: 'what is wrong, with the evidence' },
          impact: { type: 'string', description: 'what goes wrong for whom, and when' },
          fix: { type: 'string', description: 'the concrete recommended fix' },
        },
        required: ['severity', 'title', 'where', 'problem', 'fix'],
      },
    },
    improvements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          where: { type: 'string' },
          suggestion: { type: 'string' },
        },
        required: ['title', 'suggestion'],
      },
    },
    not_covered: { type: 'string', description: 'one or two sentences: only what in your share you were unable to read or judge. Not a summary of what you did. Empty if nothing.' },
  },
  required: ['findings'],
}

const VERDICTS = {
  type: 'object',
  properties: {
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          confirmed: { type: 'boolean' },
          severity: { type: 'string', enum: ['major', 'medium', 'minor'], description: 'the severity you would give it' },
          evidence: { type: 'string', description: 'two or three sentences: what you opened or ran, and what it showed' },
        },
        required: ['id', 'confirmed', 'severity', 'evidence'],
      },
    },
  },
  required: ['verdicts'],
}

const tag = it => (it.chunk.name ? `:${it.chunk.name}` : '')

const findPrompt = it => `You are one of three reviewers auditing the latest changes in the git repository at ${repo}.

Your lens: ${it.lens.key}. ${it.lens.brief}

What to audit:
${scope}
${it.chunk.paths.length ? `\nYour share is only these paths (another reviewer has the rest):\n${it.chunk.paths.join('\n')}\n` : ''}${notes ? `\nContext from the person who asked:\n${notes}\n` : ''}
${RULES}
- At most 5 minor findings: keep the most useful.
- Separately, up to 2 improvements: not defects, changes that would make this code clearly better for little effort.
- An empty list is a valid answer. Do not invent findings to fill it.`

const checkPrompt = (it, heavy) => `Another reviewer audited the latest changes in the git repository at ${repo} and reported the findings below. Check each one against the code and try to refute it: is the cited code really there, does the failure really happen given the callers and guards around it, was it caused or made worse by the audited changes, is the severity right? If you cannot confirm a finding from the code, it is not confirmed.

What was audited:
${scope}

${RULES}

Return one verdict per finding id.

Findings:
${JSON.stringify(heavy, null, 1)}`

const items = chunks.flatMap(chunk => LENSES.map(lens => ({ lens, chunk })))
if (chunks.length > 1) log(`${chunks.length} chunks, ${items.length} reviewers: ${chunks.map(c => c.name).join(', ')}`)

const results = await pipeline(
  items,
  it => agent(findPrompt(it), { label: `find:${it.lens.key}${tag(it)}`, phase: 'Find', schema: FINDINGS }),
  async (res, it) => {
    if (!res) return null
    const all = res.findings.map((f, i) => ({ id: i + 1, ...f }))
    const heavy = all.filter(f => f.severity !== 'minor')
    if (!heavy.length) return { res, all, verdicts: [] }
    const v = await agent(checkPrompt(it, heavy), { label: `check:${it.lens.key}${tag(it)}`, phase: 'Check', schema: VERDICTS })
    return { res, all, verdicts: v ? v.verdicts : null }
  }
)

const out = { findings: [], improvements: [], dropped: [], not_covered: [], failed_reviewers: [] }
results.forEach((r, i) => {
  const it = items[i]
  const name = `${it.lens.key}${tag(it)}`
  if (!r) { out.failed_reviewers.push(name); return }
  if (r.res.not_covered) out.not_covered.push(`${name}: ${r.res.not_covered}`)
  for (const imp of r.res.improvements || []) out.improvements.push({ ...imp, lens: name })
  for (const f of r.all) {
    const base = { severity: f.severity, title: f.title, where: f.where, problem: f.problem, impact: f.impact || '', fix: f.fix, lens: name }
    if (f.severity === 'minor') { out.findings.push({ ...base, check: 'not checked (minor)' }); continue }
    if (r.verdicts === null) { out.findings.push({ ...base, check: 'NOT CHECKED: the checker did not finish' }); continue }
    const v = r.verdicts.find(x => x.id === f.id)
    if (!v) out.findings.push({ ...base, check: 'NOT CHECKED: no verdict returned' })
    else if (v.confirmed) out.findings.push({ ...base, severity: v.severity, reported_as: f.severity, check: `checked: ${v.evidence}` })
    else out.dropped.push({ title: f.title, where: f.where, lens: name, reason: v.evidence })
  }
})

const n = s => out.findings.filter(f => f.severity === s).length
log(`major ${n('major')}, medium ${n('medium')}, minor ${n('minor')}; dropped after checking ${out.dropped.length}`)
if (out.failed_reviewers.length) log(`reviewers that did not finish: ${out.failed_reviewers.join(', ')}`)
return out
