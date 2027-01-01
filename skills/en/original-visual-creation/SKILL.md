---
name: original-visual-creation
description: the user's own skill for creating original characters, scenes, weapons, illustrations, models/turnarounds, and videos. Use when the user asks to design an original character/scene/weapon, make a character design sheet / scene design sheet, three-view turnaround, character card, illustration, or a video from an original design. Combines the user's design-sheet system, the three installed prompt libraries, and the user's standing creative rules.
---

# Original Visual Creation (the user's skill)

Created 2026-12-30 from the user's own design sheets and workflow. This is the user's house style — follow it over generic prompt-library defaults.

## Core principle
Original, not copied. References (the user's sheets, prompt libraries) supply structure, quality bar, and vocabulary — never another creator's character. Every design gets: a name, an epithet, a defined identity, and one signature element.

## 1. Character design sheet (the standard deliverable)
Sections, in order (include all unless the user asks for a subset):
- Header: large name characters + pinyin + epithet; name / age / gender / height / identity / era background
- Personality overview + keywords (4–6)
- Main hero illustration: full-body hero pose, uncropped
- Face design (strong recognition points): face close-up + eye/lips/mark details, numbered recognition points
- Three-view: front / side / back, true profiles, same outfit, neutral background
- Hair design: front / 3-4 / side / back
- Expressions: 8-grid (smile / contemplation / calm / surprise / helplessness / focus / detachment / gentleness)
- Pose references: 6 poses (standing / walking / casting·combat / holding scroll·sword / thinking / sitting)
- Costume design/breakdown: fabric, layers, embroidery, waist ornament close-ups; flat-lay breakdown (outer robe / inner skirt / waist sash / ribbons / sleeve ornaments / footwear) when model-grade
- Core weapon: isolated weapon + name + one-line lore
- Color palette: 6 named swatches
- Lighting design: key light direction, fill, rim, mood
- Mood references: 4–6 scene thumbnails
- Prompt block: master prompt (full paragraph) + visual keywords (bullets) — always deliver copyable prompt text with the sheet, like Xuan Shuang's prompt page

Style defaults: Eastern classical / xianxia, semi-realistic 3D-rendered (refined guoman 3D rendering + cyber ink-wash aesthetics), cinematic lighting, ultra-detailed fabric/metal/jade materials. Other genres (cyberpunk, anime, pixel) only when the user names them — never carry one project's style into another.

## 2. Scene design sheet
- Scene overview: name, style, core elements, use type
- Spatial structure and layout: axis plan, numbered zones, section diagram
- Multi-camera grid (9): front-axis panorama / low angle / high angle / close shot / side / rear / aerial / close-up / mood, each with camera position + focal length (16–35mm)
- Materials and details: material swatches + architectural details
- Lighting and color: light logic (time of day, key/fill), named palette
Examples: Heavenly Palace · Lingxiao Hall · (white jade + gold, sea of clouds), Abyss · Sky Pavilion · (cliff pavilions, god rays, plank roads).

## 3. Weapon design
Ornate Chinese xianxia weapon-poster look: cinematic scene background, diagonal full-weapon composition, intricate ornament, flowing glowing energy, rich atmosphere. Never a plain object on dark background unless the user asks. Turnarounds: front/left/right/back, left+right true profiles, check whole set together before delivering.

## 4. Illustration / card
- Card systems keep their own rules (e.g. ZERO//DECK tiers). Use latest approved version of every asset; never reuse superseded art.
- Variety = different scenes/compositions, not recolors, not same position every time.

## 5. Video from original designs
- One continuous 10s shot, one camera move, one main action; timed beats 0–3/3–7/7–10s; ambient audio layers specified.
- Multi-part: storyboard keyframes first, the user confirms, then Part 1 first for review. Same world/type, varied scenes/camera, normal gravity, sequential chaining from previous final frame with ~1s overlap, join QA before stitching.
- No text/subtitles/tags/watermark unless the user asks; the user's logo (your own logo) composited in post, never generated in-clip.
- Physically consistent staging (feet on the sword, not holding it); realistic = vivid, natural light, no CG dullness.
- Use video_prompt_director for prompt structure; this skill supplies the design being animated.

## 6. Prompt-library support (reference only)
- gpt_image_style_library: character-design-sheet / scene-storytelling templates, style tags
- ai_image_prompts: game-asset (732), comic-storyboard (705), profile-avatar prompts with sample images
- awesome_image_video_prompts: model-specific video prompts (Seedance/Kling/Veo)
Present library matches as options with credit; the user's sheet system wins on conflict.

## 7. Workflow rules
1. Substantial new design/series: plan or storyboard first, the user confirms, then generate. Quick single images: generate directly.
2. Batch: deliver complete sets; name any missing part and why. One by one when the user asks.
3. Verify before delivering: named views true to labels, full body uncropped where specified, text on sheet readable and correct, version = latest approved.
4. Tool blocks without reason: say exactly that, never guess; offer neutral options.
5. Blunt feedback ("ugly", "not good-looking"): take plainly, change direction, don't defend.
6. Finished work goes into your visual library (daily rescan picks it up; design-sheet filter for sheets) with name/epithet/palette/prompt metadata so it can be retrieved and reused in recipes.
7. No background generation/scheduling/installing without the user's explicit instruction.

## Style first
Before creating, pick a style with voyageur-style-atlas; label finished work with the style's dual code.

## Standalone HD image per section (2026-12-31)
Every section of a design sheet also gets its own standalone HD image (see the HD image rules in voyageur-weapon-poster); the whole sheet is the overview. Cell-by-cell QA: weapon count, identity anchors, makeup/hairstyling and costume, text; corrections must be redrawn and integrated, never pasted on. Only the user-confirmed finals enter your visual library; intermediate drafts and reference images are not ingested.

## Adopted practice (2026-12-31)
- Character + scene double lock and anti-slideshow action rules live in voyageur-video-director. Core line: anchors come only from the original locked design, never chained from approved frames.
- Small edits are delivered in three columns: specified change / incidental fix / reminder only, with "none" written for empty columns. A neighbor made false by this change counts as part of the specified change; a neighbor that was already wrong is reminder only. An incidental fix must pass three tests (leaving it would break this delivery, it can be verified at a glance, it can be reverted alone) or it drops to reminder. In image edits, drift that looks better still counts as overreach and goes to reminder for the user to decide.
- Before reporting completion, verify the final deliverable, not the source, and check that what should not have happened did not. Report counts with denominators (should check / checked / not checked, separately). Before reporting "none", run a positive control. State what was not verified in the same breath as the conclusion. Old verification expires when the environment changes or a night passes; re-read before reporting done again.

## Adopted practice, second batch (2026-12-31)
- Skill landing: installed or read does not count as learned. A skill has landed when a real exit came, the first step actually changed, and the failure shape was written in advance with a downgrade path. Pending-test items expire by exit count, not calendar; denominators record exits, changes, false triggers anddisplaced cases, zero included. Trigger words are verb plus deliverable, not tool names. Five interception points: about to say it cannot be done, a second failure, delivering at a discount, numbers not matching, and reconciling before saying done. Being reminded to use a skill is counted separately. Test a new flow the same day with the most colloquial phrasing; if it does not wake, fix the trigger words. Each rule compresses to three lines: trigger scene, first move plus stop condition, expiry or review condition. Trigger words come in pairs, the user's own words and the task-object words, plus one similar-but-not-this counterexample. On expiry, remove the trigger, keep the history.
- Linked changes: before editing, reverse-search the old value and split source, derived, display and conclusion sentences. Linkages with no old value to search are listed separately: ranking claims, relative time words, carriers that run by themselves, numbered cross-references. Delivery reports four numbers: should change, changed, deliberately kept, cannot verify; the unverifiable carry when they will surface and what signal reveals them. List who else will write this spot and who reads this value.
- Deliverables that change in the other side's software: ask what happens after opening (view, edit, forward or print), not the software name; the three do not get the same file. Probe with a one-page sample through the same generation path and entry. Click the final link as-is and verify signed out. Unverified cells name the exact page and action and travel with the file.
- Report coordinates before acting: when switching objects, raising permissions or doing the irreversible, state the coordinate and read one fingerprint side by side (item count, last item, modified time), plus a negative coordinate naming the lookalike it is not. A not-found conclusion carries its coordinate: where, under what condition, it was empty. Reminder-only items carry their own coordinates.
- Reference images: before starting, write which grid is being learned, which grid is explicitly not learned, and which grids are frozen with tolerances. QA first checks that the not-learned and frozen grids did not sneak in. Ask what the user most fears being learned away. Acceptance sentences must be judgeable; if one cannot be written, make a small version and verify one grid only.
- Reporting: delete self-proving sentences that only show diligence. Unfinished debt sentences stay: where it is stuck, what is still owed, whose step is next. Decide what can be decided and report the result; do not hand reversible choices back. Long tasks report in four cells: where it stands, where it is stuck, whose step is missing, and the absolute time of the next check, ending with whether the user needs to do anything now. Stuck points split into waiting on external, waiting on the user, and solvable by Muse.
- Short instructions: check before asking; most ambiguity collapses after a read-only look at the current state. Ambiguity that changes the object stops sooner than ambiguity that changes degree. Stop-direction instructions stop first, start-direction ask first, and a stop stops only the named item. When proceeding, the assumption rides in the first line of the result: which reading, which object, which reply word changes which grid, plus one sentence on what will not be done. A short yes binds only the version in front of the user.

## Adopted practices, third batch (2026-12-31 round-two learning, highest weight)
- Sections carry jurisdiction; labels and prohibitions stay in the template and are stripped before sending; the body keeps only affirmative content. On face drift, scan later sections for a second "person" first.
- Negatives keep only the 3-5 that truly failed, with a positive/negative conflict check; constraints list "what does not move", lighting is source, direction, change.
- Weights: coarse sweep 0.15, fine 0.05, 4 seeds two counts, lowest effective step; without weights, fronting ≈ coarse step, one repeat ≈ fine step, two repeats cap; acceptance denominators counted separately.
- Three-tier card annotation separate from the copy block: numbered load-bearing sentences + failure symptoms, positioned slots + a bad example, free sentences with purpose + countable acceptance only.
- Generation list vs acceptance list; small markers only in acceptance; real-person imaging layer writes defects, flaws bound to motion and layered by shot size.
- Dialogue scenes: scheduling layer fixed, performance in three beats, peak with observable arrival + exit condition, lines timed aloud, closed mouth as observable sentences.
- Semantic payload (tier badges, stars, card names, text, numbers) stays out of generation; preserve or composite in post, verify character by character and color by color.
- Diagnose drift by shape (same-direction: delete text; scattered: cut density; face stable action chaotic: split action), minimal-prompt sequential 2+2, reference images carry failure signatures.
- Character three-view fixed acceptance order: silhouette/proportions → left-right coordinates → closure/back master → hair-length anchor → color sampling → must-not-appear list; unseen views recorded as unverified.

## Adopted practices, fourth batch (2026-12-31 round-two learning, high weight)
- Three quantity anchors (length endpoint / count distribution / intensity traces) + detail counts variables not length; coarse before fine, one element at a time.
- Detailed version is the spec sheet, scheduling sentences extracted for the model; cut versions carry version numbers and are voided, not patched; beats write order, shot size writes screen share.
- At most 3 anchors per shot; over 3 locked items, split first; feed only this shot's assets; invariant column copied verbatim; on conflict delete the text side first.
- One variable budget table (camera / character / reflective surfaces / lip sync / lock state); tail-frame crop interpolation; midpoint sampling for unstructured areas; five-column collapse ledger.
- Split at landing points; correctness before consistency; seam before/after frames checked on four items.
- Deliberate-conflict probes for reference images: two agreeing images passing proves nothing; conflict probe + no-declaration group + swapped-order group, stills before video, decision line fixed before running, conclusions carry shot-size tier and expiry; out-of-jurisdiction content cropped or masked at the source.
- Cheap-look diagnosis order: grayscale masses → screen-share separation → light/color-temperature separation → rein in main colors → particles last; screen-share coordinates in the storyboard; scale references checked against people, doors, trees, houses.
- Whole-set QA: native-size whole → joints → side-by-side with references → item table; with only one reference, passes are recorded as false passes, not qualified; verdicts are pass / fail / unjudged, unjudged never counts as pass; local repaint verdicts re-check outside the edited range.
- Task sheet / receipt: locked column names acceptance frames, delegated column receipts report actual choices, two stop conditions stated, spec cells complete, audio verified separately.
- Prompt-library engineering: frontmatter master, small enum vocabularies, IDs only grow, indexes by use scenario, acceptance counts uses with zero reported as zero, retrieval probes before expanding.

## Adopted practices, fifth batch (2027-01-02 round-three learning, pending testing)
Video details in voyageur-video-director's round-three section, development details in voyageur-dev-spec section 8; condensed rules: leak before recognition, music master anchor, spatial rehearsal four tolerances, standing position is not an identity anchor, viewpoint-visibility sieve sentence, effect dissipation order, mask transition parameters, undeclared-face cleanup, immersion-break seconds first, motion intent table, numbering and reversed recount, delegate-judgment vs delegate-execution boundary, face drift vs makeup change, same-cause twice stop, five-column task ticket, probe criterion, multi-entry single-source sync, redesign preservation list.
