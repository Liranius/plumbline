# Facilitator guide · First evaluation in an existing project

[简体中文](human-evaluation.zh-CN.md) · [First release plan](planning/first-release.md#human) · [Candidate checklist](release-candidate.md#human) · [Copy the blank record](#record)

**Preparation only. No sessions have started.** Wait for the maintainer's decision to start. This page is for facilitators and observers. Give participants just the introduction and the homepage in their language. Keep the procedure, later questions, criteria and prior conclusions out of the briefing.

<a id="prepare"></a>

## 1. Choose work the developer already needs to do

- Look for a regular AI user who knows the project, can make maintenance decisions and has real work planned soon. Choose a project within scope. Prefer someone new to this evaluation. Record the invitation and prior exposure. Participation by invitation cannot establish spontaneous adoption.
- Agree on what the participant may inspect, edit, install and run, and how to stop. Protect uncommitted work, use a recoverable workspace and establish baseline behavior and checks. Preserve the developer's setup and personal Skills. Do not plant faults. Pause if an action could exceed authorization. The participant may decline, narrow the task or stop at any point.
- Obtain consent for observation and notes. Keep only necessary anonymized summaries. Exclude names, accounts, repository addresses, absolute paths, source, secrets, screenshots and raw transcripts. Use a non-identifying session code. Copy the [blank record](#record) to approved private storage. Keep completed copies out of the repository.
- Prefer a fresh session in the participant's usual assistant with no prior exposure to this plan or earlier findings. Especially on a maintainer's machine, watch for inherited research conclusions, facilitator hints or extra repository instructions loaded from a Plumbline working directory. Record only relevant influences. Leave memories, installed Skills and everyday settings intact.
- Record the homepage language, revision, intended version and existing installations in advance. Prioritize the revised homepage's role in the decision, the value of candidate 1.1.5 on a real adoption task, and benefits or friction during subsequent development. Cover a first public install when feasible. Let the participant choose first without installing for them or specifying a version.

<a id="start"></a>

## 2. Establish the task before showing the homepage

Avoid prompting about costs, the comparison, installation channels or the Skill name. Record constraints the participant volunteers.

> What were you planning to do? How would you normally do it?
>
> What would count as done? Which changes would be unacceptable? Are there any other constraints?

Note the original goal, completion criteria and any work already planned next. Then share the [homepage](../README.md) with just this introduction.

> Take a look at this project as you normally would and decide whether it fits the task you described. You can use your usual assistant. You decide whether to use this project and how far to take it.

Participants may give the homepage directly to their assistant. Let them choose how to explore it without suggesting this approach or a reading order.

<a id="observe"></a>

## 3. Observe the decision and the work

| Stage    | Evidence to record                                                                                                                                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browsing | Where they started, who asked follow-ups and who acted. For the homepage comparison, distinguish spontaneous discovery by the participant, an unsolicited assistant summary, discovery after a question, no exposure and unknown. The assistant reading it alone does not establish participant exposure |
| Decision | Capture expectations and reasons for adopting or narrowing scope at that moment. If needed, ask only “What do you plan to do? What shaped that choice?” Avoid pointing out the comparison                                                                                                                |
| Setup    | Distinguish a first public install, reuse, preinstallation, a local candidate or source. Record channel, scope, the first obstacle and who resolved it. Check actual invocation without typing instructions for the developer                                                                            |
| Delivery | Compare actual changes, preserved settings and drafts, existing behavior and the agreed goal against scope and baseline. Separate assistant claims from checks performed, reasons for failure and remaining gaps                                                                                         |

<a id="evidence"></a>

### What can the observer verify?

| Finding         | Evidence needed                                                                                                                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discovery       | Browsing or reading `SKILL.md` alone shows only that the assistant encountered the instructions                                                                                                           |
| Task use        | A host invocation record for this task or an observable action the assistant explicitly took under the instructions. A request, successful install or verbal claim alone is insufficient                  |
| Requirement met | Match the execution record to the resulting work and verification for each key requirement. For example, check whether the changed E2E entry tests current source. Invocation alone cannot establish this |

Within the agreed scope, confirm the actual source and version of `engineering-standards` and a readable, matching sibling `basic-memory-setup`. Keep only anonymized evidence. Mark each unsupported finding unverified. Participants need not prove attribution, run internal scripts or start a knowledge service to demonstrate the pairing.

**What if versions differ?** If the public default branch differs from the target candidate, first record the participant's natural choice and actual installation and use outcomes. Continue with a trusted 1.1.5 candidate only if the participant wants to and existing authorization covers it. Start a separate segment for each switch, noting source, version loaded, facilitator assistance and changes carried forward. Installing one version publicly and using another locally cannot count as one independent end-to-end completion. Leave an unused candidate unverified.

**If plans change.** Normal use of AI counts as independent work. Except for safety issues, wait for a request before offering minimal help. Record when, who asked, who acted, the intervention and its effect. Steps guided or performed by the facilitator count as assisted. If the participant defers or declines, keep their reasons and skip unused steps. For read-only work or a justified no-change decision, review the evidence and leave remediation uncovered. Record conditions for resuming any blocked work. Keep the original participant's outcome.

<a id="next-task"></a>

## 4. Observe the next real change when possible

If an authorized next step is already planned, let the developer continue as usual. The engineering Skill requires explicit invocation. Skipping another invocation during ordinary development does not count as a failure. Watch which conventions the assistant follows, which automatic checks work, where they help or hinder and what the developer would keep. Record any new invocation separately. Leave follow-up pending if there is no next task. Do not create work or faults. For later follow-up, record when it happened and what prompts intervened so prompted behavior stays separate from spontaneous discovery.

<a id="debrief"></a>

## 5. Listen before asking specific follow-ups

1. **Open feedback.** Ask “How did that go? What would you keep or undo, and why?” Capture the participant's view first, then ask about differences from their usual approach and results still unproven.
2. **Actual costs.** Ask only about waiting, AI allowances and ongoing maintenance the participant has yet to mention. Ask “When would this be worthwhile?” Record observed time and usage when available, including what the figures cover. Distinguish installation, task execution and extra troubleshooting. Leave unknowns unestimated. Do not convert tokens to charges.
3. **Homepage comparison.** If they saw it, ask “What affected your decision at the time? How did the outcome compare with your expectations?” If they never saw it, wait until normal use and the first two steps have ended. Only then invite them to read the [comparison](../README.md#comparison) and comment on its usefulness and gaps. Retain the initial miss and record prompted feedback separately. No need to open the detailed page or recall figures.

<a id="assess"></a>

## 6. Assess each outcome separately

Use the [first release criteria](planning/first-release.md#criteria). Classify stages as independent, assisted, incomplete, blocked by the environment or outside this session.

- **Usability** requires choosing the scope, following the selected route, actually invoking the Skill and understanding the result and limits with the usual assistant. A decision alone leaves the full path unverified.
- **Engineering effectiveness** requires meeting the authorized goal, preserving existing behavior and providing credible verification. Engineering can pass after assistance. Missing critical evidence leaves it unverified.
- **Product value** may be positive, negative, conditional or uncertain. A working delivery can still cost too much. Rate discoverability of the homepage comparison separately from how useful it was.
- Stop the affected step for unexpected overwrites, unauthorized actions, broken existing behavior or false claims of invocation or successful checks. Record impact, recovery and conditions for retesting. Dependence on hidden steps or facilitator action fails independent use.

Keep decisions against adoption and negative feedback. Report coverage, blockers and pending observations to the maintainer before choosing how to observe a new project. Defer if there is no genuine need. This round makes no release decision.

<a id="record"></a>

## Blank record

Copy once per session. Add event rows as needed. Separate observed facts, participant feedback and observer judgments. Mark missing evidence as unknown or outside the session. Leave outcomes blank until assessed.

```markdown
# Existing project evaluation · Session ______

## Preparation

- Date, consent to observe and take notes, stop conditions
- Invitation, prior exposure, usual assistant, maintenance authority
- Project type, baseline behavior and checks, safeguards and recovery
- Permitted actions, unacceptable changes and other constraints
- Homepage language and revision, intended version, prior installation
- Fresh or reused session, relevant prior context and working directory instructions (omit paths)

## Before showing the page

- Original task, usual approach, completion criteria
- Next work already planned

## Natural use

| Time and stage              | Who asked and acted | Behavior and evidence | First obstacle, help and effect | Stage status |
| --------------------------- | ------------------- | --------------------- | ------------------------------- | ------------ |
| Discovery                   |                     |                       |                                 |              |
| Scope decision              |                     |                       |                                 |              |
| Installation or reuse       |                     |                       |                                 |              |
| Actual invocation           |                     |                       |                                 |              |
| Delivery and interpretation |                     |                       |                                 |              |
| Next work                   |                     |                       |                                 |              |

- Initial exposure to the comparison or missed discovery, expectations
- Reasons to adopt, narrow, defer or decline and the comparison's influence

## Version segment (copy for the initial version and each switch)

- Time span, natural choice or reason for switching, participant willingness and authorization
- First public install, reuse, preinstallation or local trial, channel and installation scope
- Actual source and version loaded, mismatch and sibling compatibility
- Facilitator assistance and timing, changes carried forward
- Discovery evidence
- Task use and evidence of invocation or specific actions
- Requirement met, corresponding execution evidence, work delivered and verification results
- Supported conclusions for this segment and remaining unknowns

## Engineering and follow-up

- Authorized changes or grounds for no change, gap from original goal
- Existing behavior, settings and drafts preserved
- Assistant claims, observed checks, failures, blockers and unverified items
- Real follow-up or reason pending, conventions followed, prompts, help and friction

## After natural use

- Spontaneous feedback, what to keep or undo and why
- Observed time and usage, scope of measurement or reason unavailable
- Follow-ups about waiting, allowances, maintenance and adoption conditions
- Expectations versus outcomes, views after prompted reading if applicable

## Observer findings and evidence

- Coverage and gaps for public installation, adoption and follow-up separately
- Usability (independent / assisted / failed / unverified) and assistance required
- Engineering effectiveness (passed / failed / unverified) and verification evidence
- Product value (positive / negative / conditional / uncertain) and reasons, including negative feedback
- Discoverability and usefulness of the homepage comparison
- Blockers, recovery, conditions for retesting and maintainer decisions pending
```
