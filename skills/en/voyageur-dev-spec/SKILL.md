---
name: voyageur-dev-spec
description: Voyageur Dev Spec — an execution spec for software/game development. Every project keeps one manual (MANUAL.md) at its root that any AI must read before working; the manual holds current state, update log, how to change things, no-go zones, rollback, where things live, and a handover section. Use when starting, continuing, handing over, releasing or rolling back a software/game project, or when asked for a project manual / dev spec / handover doc.
---

# Voyageur Dev Spec
Author: Voyageur·A Jie.

One line: **every project has one manual at its root; any AI (or person) reads it before touching anything, and updates it after every change — no update, not done.** The manual is the single source of truth: state, history, rules, rollback, locations, handover. Any AI can take over from it alone, without chat history or a specific machine.

## 1. Five iron rules

1. **Read first.** On entering a project, read the manual, then report three things before acting: current version and state, which part this change touches, no-go zones and rollback points. No manual yet? Create one from the template in section 5 — write the true state, mark unknowns "unconfirmed", never invent.
2. **Update after changing.** Any change to code, assets or structure updates the manual in the same pass (state, log, handover at minimum). Code changed, manual not changed = not done.
3. **Plain Markdown, self-contained.** Relative paths rooted at the repo, copy-pasteable commands, every entry self-contained. An absolute path or home directory in the text is itself an "unconfirmed" marker — scan for it mechanically before release. Things that cannot enter the repo are named with a count, never a path.
4. **Append-only history.** Update log, decision records, bug ledger and promotion records only grow. Supersede old entries with new ones; never rewrite old lines.
5. **Reality wins.** Where manual and reality disagree, reality is right — and fix the manual on the spot. State this licence as prominently as the handover resume point.

## 2. Execution flow (every work session)

1. **Read.** Read the whole manual (large projects: source-of-truth line + handover + no-go zones first, then the relevant sections). Check the version pointer and fingerprints (item count + last ID/hash) against reality. Mismatch: stop, report the difference, never substitute a similar name; return the missing-items list as-is.
2. **Report three things.** Current version/state; the scope of this change (files); no-go zones and rollback points. Also name: who is the final judge of "done", and who holds the budget when trade-offs conflict.
3. **Define done before starting.** "Done" in observable form (this screen, this action → what happens within how many seconds; numeric ranges; where failure is visible). The unit of delegated work is "one behaviour a machine can judge pass/fail", not file or line counts. Briefs give only: touchable files, interface definitions, one similar implementation, prohibitions, caller conventions. Number premises P1, P2…; every diff block maps to a premise number or drops to unconfirmed. Tests are prepared by the delegator (visible tests carry the spec, hidden tests prevent teaching to the test); implementer-written tests share the implementer's misunderstanding and go green together.
4. **Change.** Only the reported scope. A neighbour made false by this change is part of the change; a neighbour already wrong beforehand is reminder-only. Touching a no-go zone, changing the pass/fail yardstick, or anything irreversible: stop and confirm first. Never delegate the deciding seat — design judgement, safety boundaries, undecided spec, cross-file impact, test-weakening changes, irreversible operations. Delegate only judgeable work.
5. **Verify.** Verify in the state the user actually opens (previous progress, leftover filters, old save data), not from a clean entry. Pass = the interrupted task resumes where it stopped and the first move works. Report three judgements separately — did it arrive / still there after reopening / neighbours unbroken — with denominators (should-check / checked / not-checked). Before reporting "none", run a positive control (feed one bad input; a green that cannot go red is not evidence). Report verbs downgrade with evidence: changed / passed at my entry / seen at their entry — the weakest judgement sets the verb. All-green automation means "no breakage detected", not "nothing broken"; finish with a visual pass. For stateful features, first classify where state lives and how long (server/client/process-bound, whether confirmation consumes it), one line at the top of the ledger with date and version marker; reconcile by ID-set fingerprint and keep one deliberately excluded control item.
6. **Deliver in three columns.** Specified changes / incidental fixes / reminders only; empty columns written as "none". An incidental fix must pass all three: leaving it breaks this delivery, verifiable at a glance, revertible alone. Touching the user's landmarks (titles, order, familiar wording) always drops to reminder.
7. **Update the manual.** State, log (new entry), handover (resume point / unconfirmed line) in sync; version identical in three places (manual, in-code version, release package name). Unconfirmed changes are debt, not progress: if the same screen/problem already has an unconfirmed fix, no second fix stacks on it — build and look at the real screen first. Keep the before-screen for side-by-side comparison; never rely on "feels better".
8. **Failure handling.** Same-shape failure twice → change the cut or add premises; never run the same brief a third time. Record failure type (mechanical / spec misread / broke existing behaviour). Hand-backs carry four things: diff, test output, touched and untouched scope, where it stopped and why. Silence does not mean nothing happened — check residual side effects before reassigning. Uncertain outcomes are read back before any retry.

## 3. The manual's seven sections

Open with three lines: **source of truth** (this file is canonical; where copies live; which wins), **current version + state** (self-claimed stage and verified stage on separate lines; promotion belongs to the verifier; empty second line = not promoted, never use as finished), **version pointer** (which old fingerprint this version supersedes, where the old version is retired; on release the old version moves to the retired area immediately — never two "current" versions alive).

1. **What exists now.** Module/file/feature inventory; the entry holds conclusions + pointers, detail lives in the linked files. Game projects add a win/lose decision table and a state×action table (including empty state / failure return / save-then-reload rows). Every item carries its line: verified up to here / unconfirmed from here, and unconfirmed splits into "deliberately excluded" vs "not yet looked at".
2. **What changed each time.** Reverse chronological, append-only. Each entry: date, version, what changed, why, scope, when to re-check; categories Added / Changed / Deprecated / Removed / Fixed / Security; unreleased changes sit in an Unreleased area first. Mark confirmed vs unconfirmed. History's value is picking one line back out of a diff, not whole-version resurrection — so "why" is never optional.
3. **How to change things.** Build/test/run commands (copy-pasteable, prerequisites included, environment named); linked-change list (change A ⇒ sync B, C); final judge and budget holder; frozen interfaces (file formats, ID naming, numeric-table columns freeze first; look and copy may stay provisional); delegation and verification method (section 2); build record format (command + composition + exit code + artifact count/hash + log location + warning count; failure summary: kind, first relevant line, diff from last run, at most 3 failure signatures including one unlike the first).
4. **Watch out (no-go zones).** What must not be touched; decided-not-to-do items recorded separately so settled rejections are not re-litigated as unexamined; each no-go rule paired with one nearby non-example to prevent scope creep. Version requirements as quadruples (number + source + confirmed date + applicable scope); the side that actually blocks at runtime is canonical; when two places disagree, record the disagreement itself. Silent failure: suspect the entry gate (version requirement) before the code. The manual itself opens with "when not to use this" to prevent mis-triggering.
5. **Rollback (three levels).** Level 1: undo this change (git restore / backup file). Level 2: back to the previous version (tag / release package). Level 3: whole-project restore (off-site backup). Each level states: where the rollback point is, how to restore, and the first confirmation check after restoring (proof of "latest"), decided in advance. Backups are labelled "what this replaces, what restoring discards" so multiple copies never hide the canonical one; restore relationships to the same moment together. Drill record in four cells: what was restored / what was not / did the first move work / how long it took — untested parts written as untested. Someone other than the author drills using only the manual; wherever they get lost is a missing address in the manual — fill it in on the spot. Pre-set the signal for abandoning restore in favour of rebuilding. A drill copy must not run itself (scheduled jobs double-firing); record how it is dismantled afterwards.
6. **Where things live.** Source (private repo), release packages (zip/store), asset sources, backups — each with its place. Tracking by allowlist, not everything; secret scanning in the pre-release check. File stages numbered only (00 raw / 10 intermediate / 20 finished), never tense words ("final version" naming both plan and result is an accident source). Fingerprints (size/hash) govern identity, content probes (head/tail markers, spot checks) govern content; neither substitutes for the other. Declare pinned vs tracking versions (continuation work pins to commit level; current-state work re-fetches at start and diffs).
7. **Handover (for the next AI).** Exactly one heavy resume point: the first thing to open + what opening it decides + who to ask if it cannot be opened. Everything else demotes to pointers named by their opening scene; a second entry carries no weight and vanishes silently once decided — not debt. One line: "what was not given; what was not given must not be treated as non-existent." Handover briefs define done first, background is the minimum set derived backwards from done. State auto-void conditions (premises changed → stop in place, hand back three lines of half-finished state, never finish on a stale brief); expiry / re-check triggers, expired briefs auto-demote. Hand-backs include: autonomous-decision list (sorted by precedent / expensive-to-revert / one-off, agonised decisions flagged separately on top), what I did not touch, self-verification receipts giving evidence locations, not conclusions. Verification judges blind first, then compares with self-reports; per item pass / fail / untestable with own evidence — verification with zero own actions is mere relay. Rework splits into missing background / wrong cut / execution error before deciding what to fix. Waiting seats and stop authority are named by seat, not person; empty-seat default direction plus a one-line "stopped due to empty seat" with date. Do not keep whole material bundles — keep only the one line that changed a judgement, plus the name of the judgement it changed.

## 4. The twelve supplements (where they land)

1. **Version numbers.** Semantic MAJOR.MINOR.PATCH (incompatible → MAJOR, feature → MINOR, fix → PATCH); identical in manual, code and package name; requirement quadruples per section 3.4.
2. **Save-data compatibility** (mandatory check for games). One envelope {schema version v, seq, savedAt, payload, checksum over the canonical payload}; never split across keys. A/B double slots: write the non-pointed slot → read back and verify checksum → flip only the pointer. Pointer corrupt: read both slots, take the larger seq. Migrations v1→v2→v3 as a pure-function chain; results written to the opposite slot and verified before flipping; the old save is never overwritten before migration is certain. Unknown future-version saves open read-only, overwriting forbidden (an old build must not crush a new save). Both slots unreadable ≠ no save: record the "unreadable" fact and forbid overwriting before an explicit new game, so the first autosave never silently sits on a recoverable broken envelope. A/B doubles capacity; near the limit, opposite-slot write failure is recorded separately from ordinary save failure — never degrade into delete-old-then-write. Ordinary changes debounce; hidden/pagehide flushes synchronously; milestones (purchase/unlock/clear) save immediately. Multi-tab: re-read seq before writing; if it advanced, stop overwriting.
3. **Environment and dependency locking.** Runtime/engine/toolchain versions, dependency list and lockfile, commands carrying their own prerequisites (environment variables do not survive non-interactive shells). List premises at the start (toolchain / target / dependency state / success criteria); each new external fact, dead-end cause or changed criterion counts +1; around 3, re-list premises and re-plan (a signal, not a hard threshold). Command and tool names are assertions about the other side's environment: attach one read-only prerequisite check; if it fails, no substitutes — stop.
4. **Build and test.** Record command + composition + exit code + artifact hash + log location + warning count as a set; record composition on success too, or reproduction conditions are lost. Logs never enter context whole — use the summary form. Game prototypes verify one full loop first (start → act → succeed/fail → result → play again) and the reason a run ends; three minimum tests: can a first-timer finish with no explanation (where they stop separates unreadable screen from unreadable controls), can they say why they failed afterwards (if not, feedback is insufficient), is there a reason to play again. Screenshots verify the picture; stopping points verify feel.
5. **Backup retention and rollback drills.** Per section 3.5: how many generations, where, drill cadence and the four-cell record.
6. **Decision records.** Each: date, decision, context, consequences, status (provisional / decided / superseded + link to successor), anchor (concrete file/function/module — check the decision before changing that spot; diffs are checked for touched anchors). "What counts as good" (the yardstick) and "how to do it" (procedure) live apart; a rule mixing both splits, the other place keeps one reference line, never a full copy. Provisional items carry a re-check trigger countable from outside (used N times / someone got stuck / qualifier dropped N times), never a feeling ("when it gets annoying"). Provisional expires back to blank by default, never auto-promotes; continuing requires re-stating. Moving a provisional item leaves one line with its destination, no reason (a reason line becomes a new address). Decided-not-to-do is recorded separately (section 3.4).
7. **Bug ledger.** Each: symptom, reproduction steps, entry state (version/save/filters), where the state lives, verified line, unconfirmed deadline by event not days (next natural open / sync / restart, whichever first; state which event, what to look at first when it comes, what it demotes to if it never comes — no event writable, no hanging entry, mark undecided), fix and evidence location. A review deliverable is reproduction steps + pass condition + one fix candidate as a set, not a list of complaints.
8. **Asset licensing.** Every asset: source, licence, commercial use / redistribution allowed or not; reference-only material marked as never entering release packages; AI-generated assets record tool and date.
9. **Large files.** A threshold (e.g. >50MB stays out of git, travels via release package/drive with a checksum recorded); tracking allowlist; generated files separated from sources, with the rebuild command written down for anything deletable-and-rebuildable.
10. **Permission columns.** May do directly / confirm first / never do — each with reach (which repo, which operation kinds), irreversible operations confirmed separately, after-the-fact traceability (commit marks/ledger), stop-loss order (remove from scope → shrink permissions → revoke), credential expiry reminders. Batch approvals dilute attention; irreversible items never join a bundle. While approval is pending, split by type: snapshot updates close as skipped with one ledger line and redo the diff next day; cumulative work merges only with the old portion and count stated at approval time. Authorisation itself is the owner's call; this skill writes boundary wording only and never routes around approval. Manual edits grade by meaning: meaning-preserving edits (typos, rewording, order) go in automatically with after-report; edits to no-go zones or the yardstick show a diff for confirmation.
11. **Manual anti-bloat.** Watch increment composition (new conclusions flowing back / old lines growing / new rules) and single-line length, not just total size; the line-length cap lives in the write-entry check, not in after-the-fact measuring. Entry holds conclusions + pointers, detail moves out — but inspection focuses on entry-vs-detail drift and whether pointers still live. Intended duplication (conclusion in entry, grounds deeper) stays; only unintended double-holding goes. Inspection is read-only and produces candidates, never auto-deletes. Before slimming: whole-file backup + hash, confirm detail has a copy, and after slimming self-test with a real question whether the answer can still be retrieved.
12. **Checksums.** Release packages, backups and large files record SHA-256 and size. Fingerprints govern identity, content probes govern content. Receipts bind to the brief version and report measured values, never restatements. Received / sent / verified are three separate states; before a receipt, never delete intermediates or overwrite sources.

## 5. Blank manual template (copy to project root as MANUAL.md)

```markdown
# <Project> Manual
Source of truth: this file is canonical. Copies: <none/paths; this file wins conflicts>.
Current version: vX.Y.Z (self-claimed stage: <in development/playable/released>)
Verified stage: <empty = not promoted; verifier + date + judgement sentence>
Version pointer: supersedes <old fingerprint>; old version retired at <path>.
When not to use this: <situations where this manual / project does not apply>

## 1. What exists now
| Module/file | State (verified to / unconfirmed from) | Pointer |
Games also: win/lose decision table, state×action table (empty/failure/save-reload rows).

## 2. What changed each time (reverse chronological, append-only)
### Unreleased
- [Added/Changed/Deprecated/Removed/Fixed/Security] <what> | why: <> | scope: <> | re-check: <condition> | confirmed/unconfirmed
### vX.Y.Z — YYYY-MM-DD
- same format

## 3. How to change things
- Environment: <runtime/engine version, requirement quadruple>
- Build/test/run: <copy-pasteable commands, prerequisites included>
- Linked changes: changing <A> requires syncing <B, C>
- Final judge: <>; budget holder: <>
- Frozen interfaces: <file formats / ID naming / numeric-table columns>
- Build record: command + composition + exit code + artifact hash + log location + warnings

## 4. Watch out (no-go zones)
- No-go: <> (nearby non-example: <>)
- Decided not to do: <> (already considered; do not re-litigate)
- Version requirements: <number + source + confirmed date + scope>

## 5. Rollback
- Level 1 (undo this change): <where/how/first confirmation check>
- Level 2 (previous version): <>
- Level 3 (whole project): <>
- Backup labels: <what it replaces, what restoring discards>; keep <N> generations
- Drill record: <date | restored | not restored | first move worked? | time taken>

## 6. Where things live
- Source: <private repo>; releases: <zip/store>; asset sources: <>; backups: <>
- Tracking allowlist: <>; large-file threshold: <>; stages: 00 raw/10 intermediate/20 finished
- Pinned vs tracking declaration: <>

## 7. Handover
- Resume point (exactly one): first open <item>; opening it decides <>; if unopenable ask <>
- Not given: <> (not given ≠ non-existent)
- Verified line: <verified to / unconfirmed from (excluded vs not yet looked)>
- Auto-void condition: <premises changed → stop, hand back three lines>
- Reality wins: where this manual and reality disagree, reality is right; fix the manual on the spot.

## Appendix: decisions / bugs / assets / permissions
- Decision: <date | decision | context | consequences | status: provisional (trigger: <>)/decided/superseded→<> | anchor: file/function>
- Bug: <symptom | reproduction | entry state | unconfirmed event deadline | evidence location>
- Asset: <file | source | licence | commercial/redistribution?>
- Permissions: direct <> / confirm first <> / never <> (reach, stop-loss order, expiry)
- Saves (games): envelope {v, seq, savedAt, payload, checksum}, A/B slots, future version read-only, both-broken never overwritten.
```

## 6. Sources and boundaries

Structure borrowed (method only, no text copied): Keep a Changelog (Unreleased area, six categories, reverse chronology), ADR decision records (context/decision/consequences/superseded status), Semantic Versioning (MAJOR.MINOR.PATCH), AGENTS.md-style root instruction files (AI entry point + build/test commands), spec-kit's yardstick/procedure separation. Forum study (25ch, 2026-12-31) added anti-bloat mechanics, the four-cell rollback drill, handover auto-void conditions, the save envelope, and evidence-downgraded report verbs — all compressed above, no separate checklists.

When not to use this: one-off small scripts, pure asset batches, single tasks clearable in chat — if the manual costs more than it saves, skip it. But anything spanning days, spanning AIs, or needing release/rollback gets one.

## 7. Volume system: read the manual for the work at hand 
One master manual plus volumes by work type. The master holds the common parts: current state, changelog, versioning, rollback, where things go, handoff, permission columns, release checks. Volumes hold only rules specific to that work; common parts live only in the master and volumes reference them without copying, preventing drift between two copies.
Seven volumes and when to read them:
1. Software/game development: save compatibility, environment and dependencies, build/test commands, bug ledger, release process. Read when coding, making games, changing tools.
2. Image/video generation: anchor locking, reference-image jurisdiction, negative prompts, acceptance lists, quota sealing and recovery, confirmed-final intake. Read when generating images/videos or design sheets.
3. Modeling/game assets: three-view masters, proportion numbers, materials/textures, format/size/export, engine import checks, card/sprite/icon specs. Read when modeling or making game assets.
4. Setting/IP: identity-anchor masters, final vs discarded versions, cross-project reuse boundaries. Read when creating or reusing characters or expanding a world; the image volume governs how to generate, this one governs what counts as final.
5. Prompt library: classification and tagging, numbering, intake confirmation, retrieval probes, bilingual block format. Read when transplanting or maintaining the prompt library.
6. Website/Space: page structure, data refresh and rescan boundaries, displayable data scope, no data loss on redesign. Read when building websites or changing Spaces.
7. Voice/audio: voice finalization, emotion annotation, music direction, loudness standards, generation vs post-compositing boundaries. Read for dubbing, readings, video music.
Release/operations is not its own volume; it is a fixed master-manual section every delivery must pass. Learning school rules stay outside the manual system.
Three anti-chaos rules: one job reads at most the master plus one volume, cross-type work checks only referenced sections; volume vs master conflicts follow the master, volume vs volume follows the volume of the work at hand with a handoff note; a new volume requires that work at least three times a month plus forbidden zones the master cannot govern, otherwise it becomes a section in the nearest volume.
Insufficient-volume escalation protocol: 1) check the related-volume pointers at the end of the volume and read only the pointed section; 2) if still insufficient, read the second volume whole and record the cross-volume reason in handoff; 3) rules written in neither volume must not be invented as standing rules — judge by the master's forbidden zones and permission columns: self-decidable items are decided, written to handoff, and reported as temporary; owner-decision items stop and ask, with the answer written into the volume; 4) after the job, fill the gap into the volume or mark it pending in handoff; a second occurrence of the same gap schedules a volume revision. Baselines: insufficiency never licenses bypassing forbidden zones — when no rule is found, take the stricter reading; escalation must be reported with which volumes were read and which rule was temporary.

## 8. Round-three learning adopted (2027-01-02, pending testing)
- Minimal task ticket: five columns (task + delivery form / hard parameters / numbered acceptance / report format / stop-loss); acceptance and report share structure, matched number by number, a missing number means a missed read. Same number rejected twice means rewrite the ticket before adding columns. Opening gate: the executor first reports what it actually saw. Evidence carries source + read-back time; same source counts once. The maker does not self-verify.
- Probe criterion: for existing tools and manuals, the criterion is a read-only probe reading back one state through the real entry; documentation claims count only as claims. Found tools get covered/gap two lines. Manuals: check limitation pages and changelogs first. Before reporting "nothing existing", run a positive control plus three search routes. Probes carry a four-part stamp (version / tier / object / time). This gate binds to the exit sentence, not the opening checklist.
- Multi-entry state sync: single source of truth; copies carry version and as-of time; each entry read back for this change's unique value. Expected state written first; scheduling is not inconsistency. New entries registered at birth; future entries re-checked against current source values before triggering. Hand-written summaries are inevitably stale entries. Copy timestamps record only last successful sync. Visual entries marked separately; data matching does not mean rendering matches. Completion weighted by reader.
- Redesign preservation list: only confirmed-good items, each with verifiable feature + entry + who confirmed when + source grade; run the old version baseline before touching. Deliberately-absent items listed separately against well-meaning restoration. Unnamed means frozen by default; off-list changes recorded as defects. Preservation states which step the other side completes with it; a longer path means not preserved. List stored separately read-only, hard-preserve/negotiable two tiers. Change dimensions carry target interval and overshoot line. Frozen samples include empty/error/overlong states.
