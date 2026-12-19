# What changes when you ask AI to use Plumbline?

[简体中文](comparison.zh-CN.md) · [Overview](../README.md#comparison) · [Quick start](quickstart.md) · [Scope](scope.md)

**Both approaches delivered working apps.** In an existing project, Plumbline 1.1.4 caught an incompatible Node version and two kinds of commit problems. Adoption took about two extra minutes. For a new app, the run with 1.1.3 finished within five seconds of the direct request but used about 3.37 million more tokens.

Versions here refer to the engineering Skill. We ran each approach once per task. To decide whether to adopt it, consider which checks you already have and which additional rules you want to maintain.

[Existing project](#existing) · [New app](#new-project) · [Cost of four approaches](#four) · [A shared blind spot](#limits) · [Earlier research](#history) · [Method](#method)

<a id="existing"></a>

## Existing project · What happens when you change environments or commit code?

To simulate taking over a bookmarking app, we adapted a public Nx example into a synthetic project with a Vue frontend, an API and a separate browser test project. All four sessions started with the same application code, configuration and seeded gaps. For example, the app imported Vue and Vue Router directly, yet only the root package declared them.

We'll start with two deliveries from the same model. Both sessions received the same business requirements. The 1.1.4 session also specified `$engineering-standards`. Here's an excerpt from the shared request, translated from Chinese.

> I plan to keep maintaining this project and use AI regularly for development. Please improve its engineering foundations to make development and delivery more reliable.
>
> Preserve existing behavior, working configuration and project structure. Minimize unrelated changes.

**The project already had safeguards.** It built successfully, and its tests could catch a broken star button after a rebuild. Both deliveries preserved the application source, API behavior and uncommitted drafts. Both made frozen installs explicit in CI, configured the browser test runner to reject `test.only` and caught a missing `await` on navigation.

### Can you still build with an incompatible Node version?

The direct AI delivery also configured strict version checks. We temporarily raised the project's Node requirement beyond the installed version and tried three operations separately.

| With an incompatible runtime             | Direct AI request   | Plumbline 1.1.4      |
| ---------------------------------------- | ------------------- | -------------------- |
| Install from the lockfile                | Installed           | Blocked              |
| Ask pnpm to print the TypeScript version | Printed the version | Blocked tool startup |
| Build the app                            | Built successfully  | Blocked              |

All three failures in the 1.1.4 delivery identified the runtime mismatch. Restoring the requirement made all three operations succeed. The version query tested whether the tool could start. It did not check application types.

### Which checks came with the project?

| What we checked                         | Direct AI request     | Plumbline 1.1.4                                         |
| --------------------------------------- | --------------------- | ------------------------------------------------------- |
| Staged code with a stray `debugger`     | No pre-commit hook    | Hook flagged the statement and failed                   |
| Commit message missing required content | No message hook       | Hook flagged missing fields and failed                  |
| Component and narrow-screen coverage    | Kept browser coverage | Added component tests and a narrow-screen keyboard test |

We ran the Git hooks against a temporary index, checked valid and invalid input, then confirmed recovery. We made no commits.

### Can a working build hide missing dependency declarations?

| The app imports Vue and Vue Router | Direct AI request | Plumbline 1.1.4    |
| ---------------------------------- | ----------------- | ------------------ |
| Root package manifest              | Declares both     | Declares both      |
| App's own package manifest         | Declares neither  | Also declares both |

If you later separate the app, its own manifest tells you what it needs. We did not test deploying it separately. The direct request added 2 files and modified 8. The 1.1.4 delivery added 22 and modified 13. The extra tests, commit rules and project knowledge settings need review. We have no long-term maintenance measurements.

<a id="new-project"></a>

## New app · The checks passed. How many tests ran?

A separate pair of sessions built a Vue 3 reading list from an empty directory using a direct request or **1.1.3**. We independently verified adding books, marking them as read, filtering unread books and keeping the data across reloads. When we made the app read and write different storage keys, both sets of application and browser tests caught the problem.

We then left `test.only` on the first browser test, as a developer might after debugging.

| Browser tests             | Direct AI request                                     | Plumbline 1.1.3                                                         |
| ------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------- |
| Normal run                | 3 passed                                              | 4 passed                                                                |
| With the exclusive marker | Full check reported success after running just 1 test | Lint failed and the browser runner also rejected it when run separately |
| After removing the marker | 3 passed again                                        | 4 passed again                                                          |

The direct request's reading list skipped keyboard and narrow-screen tests. The direct request for the Nx project above caught this same kind of mistake. The outcome depends on the project and what the assistant delivers.

| New reading list  | Seconds | Uncached input | Cached input | Output | Total tokens |
| ----------------- | ------: | -------------: | -----------: | -----: | -----------: |
| Direct AI request |  669.81 |         40,109 |      977,540 | 24,139 |    1,041,788 |
| Plumbline 1.1.3   |  674.56 |         89,430 |    4,296,221 | 23,446 |    4,409,097 |

The direct request produced 28 files and added search, sorting and editing. The 1.1.3 delivery produced 49 files including CI, commit checks, project knowledge materials and storage error tests. The sessions spent similar amounts of time on different work. File and test counts alone cannot measure quality.

<a id="four"></a>

## What if you already want AI to follow the full standards?

Back in the same Nx bookmarking project, we ran two more independent approaches alongside the two on the homepage. One request specified reading the standards, the other specified 1.1.3. We kept the first delivery from each of the four sessions, with no human follow-up prompts. All input and output counts are tokens.

| Existing project     | Seconds | Uncached input | Cached input | Output | Total tokens |
| -------------------- | ------: | -------------: | -----------: | -----: | -----------: |
| Direct AI request    |  571.52 |         43,773 |    2,514,137 | 12,309 |    2,570,219 |
| Read standards v1.18 |  886.23 |        124,677 |    9,381,816 | 24,902 |    9,531,395 |
| Plumbline 1.1.3      |  742.65 |        102,898 |    4,867,043 | 18,527 |    4,988,468 |
| Plumbline 1.1.4      |  694.76 |         95,006 |    5,994,340 | 17,937 |    6,107,283 |

- **Starting with a direct AI request.** Using 1.1.4 took 123 seconds longer, with 117% more uncached input and 138% more total tokens. The extra work included configuration, tests and troubleshooting.
- **Already following the standards.** The standards request and both Skill versions added app dependencies, runtime enforcement and commit checks. Compared with the standards request, 1.1.4 took 191 fewer seconds, with 24% less uncached input and 36% fewer total tokens. Browser test behavior still differed.
- **Comparing Skill versions.** The 1.1.4 run finished about 48 seconds sooner than 1.1.3 and used about 8% less uncached input, yet total tokens rose about 22%. Repeated waits can send context again. One run cannot establish a consistent saving from an upgrade.

<a id="limits"></a>

## What slipped through both deliveries?

We kept a working production build, broke the star button in the source, then **ran the root E2E command on its own**. A browser serving old assets would never see the change.

| Test sequence                     | Direct AI request | Read standards | 1.1.3  | 1.1.4      |
| --------------------------------- | ----------------- | -------------- | ------ | ---------- |
| Rebuild first, then test          | Caught            | Caught         | Caught | Caught     |
| Keep the old build, run E2E alone | False pass        | Caught         | Caught | False pass |

The original project already had this risk. This additional check covered the standalone entry only. It cannot establish a failure in the full CI path or attribute the difference to a version change.

**Engineering checks for the 1.1.5 candidate.** We updated the Skill guidance to require standalone entries to test current source. In isolated single-package, workspace and Nx examples, all five adapted entries built from scratch, caught the broken button, stopped on build errors and passed after recovery. This verifies the changes in those examples. **We have not rerun the AI comparison with 1.1.5. Its delivery consistency and token usage remain unknown.**

<a id="history"></a>

## What do earlier studies tell us?

- **Check coverage.** In a real project, all 120 browser tests in one suite passed before and after adoption. When we introduced faults, the updated checks caught type errors and exclusive tests that the previous setup missed. The [public keyboard test example](acceptance.md#coverage) also illustrates coverage. These before-and-after checks cannot measure the benefit of the Skill over a direct AI request.
- **Cost of reading standards.** An early static task required the comparison group to read standards and a reference project across repositories. It skipped full delivery. A later adoption study asked the comparison group to read the standards and ran two sessions per approach. The research Skill averaged 37.30% fewer total tokens, but missed direct Nx app dependencies both times and changed existing knowledge identifiers once. Tasks, versions and deliverables differed. That percentage does not apply to direct AI requests.

<a id="method"></a>

## How to read the numbers

On 2026-12-19 we ran Codex CLI 0.179.0 locally on Windows with `gpt-6.3-astra` and high reasoning effort. Within each comparison, fresh sessions had the same business requirements, starting files and permissions. The direct request had the project alone. The standards group had seven documents and the same companion Skill available to the Skill groups. Each Skill group had its specified pair. The knowledge service stayed off.

We independently checked copies of the first deliveries, introducing one fault at a time, checking the reason for failure and restoring the original files. Browser outcomes come from independent checks. We reviewed CI configuration locally without running hosted CI. Missing `await` and stale assets were additional checks. Multiple checks on one delivery still represent one sample.

Elapsed time covers process start to exit, including troubleshooting. It excludes preinstallation, human review and independent verification. The reading list sessions faced browser launch restrictions. The four existing-project sessions used a revised sandbox and still encountered delays stopping servers. Read the two comparisons separately. Total tokens equal uncached input plus cached input plus output. Cache hits, waiting and scope all affect usage. These figures cannot predict bills or long-term returns.
