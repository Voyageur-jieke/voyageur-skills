---
name: voyageur-prompt-workshop
description: Take reference prompts from the user's local libraries, extract their structure and technique, then rewrite and optimize them into the user's own Voyageur prompt library in the user's style and specs. Use when the user wants prompt inspiration, a prompt for a subject, or to convert reference prompts into their own.
---

# Voyageur Prompt Workshop (optimize-and-ingest edition)
Author: Voyageur·A Jie.

## Positioning
Reference prompts are only raw material. The goal is to **dissect, optimize, and rewrite** other people's prompts into the user's own Voyageur prompts, stored in the user's prompt library as the user's assets. Not collecting other people's original text.

## Optimization pipeline
1. **Retrieve raw material**: search the local reference libraries by subject (ai-image-prompts / gpt-image-style-library / awesome-image-video-prompts) and the Voyageur Style Atlas (five-dimension breakdown, dual codes).
2. **Dissect the skeleton**: extract structure and technique — composition, lighting, materials, camera, mood words, negative words — without keeping the original wording or anyone else's characters/IP.
3. **Rewrite and optimize**:
 - Rewrite in the user's subjects and styles (Eastern fantasy / guofeng xianxia, realistic ink-wash, semi-realistic 3D guoman CG, etc., as the user specifies)
 - Fill in the user's specs: no text or watermark (unless specified), physically plausible, complete and uncropped, clearly positioned art style
 - Strengthen effective words, delete redundant ones, fix logical contradictions (e.g. confusing light effects with a core)
 - Bilingual versions: Chinese explanatory version + English generation version
4. **Classify and label**: subject / weapon type or main subject / art style / main color / layout / use scenario, with a Voyageur code.
5. **Ingest**: after the user confirms, the optimized version is stored in the prompt category of your visual library as the user's original prompt; the raw-material source is kept only as a one-line credit in internal records (license requirement) and is not shown externally with the prompt.

## Rules
- The optimized version must be genuinely rewritten: changed wording, changed subject details, reorganized in the user's style — never copy the original text verbatim.
- Other people's characters, brands, and IP are not carried over; only general technique is used.
- Never copy and redistribute whole passages from any source; always write original wording.
- When optimizing in batches, show the user one image / one prompt at a time for confirmation; ingest only after confirmation.
- The optimized version must carry no less information than the original: write in sections [Subject] [Opponent/secondary subject] [Environment] [Lighting] [Specs], detailed down to pose, fabric state, expression, and particles; always include negative prompts (Chinese and English), with targeted error prevention (extra weapons, guard deformation, fingers, modern elements, etc.).
- Stylized 3D clay recipe: stylized 3D clay render + smooth sculpted + matte; fingerprint/photograph turns it into a real object, ultra detailed turns it into a refined figurine — avoid both (verified across three versions, 2026-12-31).
- Keep all categories (the user, 2026-12-31): not only guofeng — real-person selfies / product / social media are all needed; remove only politically sensitive content (including election-poster templates). The concrete style is set per the user's direction at the time.
- Sensitivity standard (clarified by the user, 2026-12-31): sensitive = political content (political figures / elections / propaganda, etc.) — remove those; keep all other categories as reference, restyling per direction.
- Election-poster templates are also removed (the user confirmed 2026-12-31 that they are a problem); all 52 political items are removed with no relaxation.

- Card format: English block first (prompt + negative in one code block), Chinese block second (prompt + negative in one code block); never interleave EN/CN, so users copy in one click.
- Each card has Concise and Detailed versions in both languages: English block (Concise code block, Detailed code block), then Chinese block (concise, detailed). Concise keeps all key elements tight; Detailed is structured [Subject][Environment][Lighting][Specs].

## Two-Axis Taxonomy (2026-12-31)
Classify prompts on two axes, not a single folder:
Axis 1 Style: guofeng classical / ink wash / xuanhuan xianxia / dark gothic / future tech cyberpunk / healing Japanese / nature landscape / action blockbuster / photorealistic / film advertising / sci-fi suspense / semi-realistic 3D donghua CG / game CG / 2D anime.
Axis 2 Use: game assets / character illustration (tachie) / character modeling reference / scene modeling reference / weapons artifacts / VFX skills / materials textures / animation storyboard / game CG video / real-person portrait / camera language.
Each card carries style + use tags; folders by use, filter by style tag.
Quality bar: concrete subject (identity/face/hair/costume material), clear composition (shot scale/angle/frame share), depth layers (blurred foreground/subject/distant atmosphere), directional light (backlight/god rays/bokeh), full parameters (--ar/--v/--s/--no). Camera language is its own category (handheld/orbit/dolly zoom/whip pan/telephoto compression, 21 techniques).

## Photography Axes (2026-12-31)
Scene 6 viewpoints: frontal eye-level wide baseline / 45-degree side medium / low-angle up / diagonal high overhead / 90-degree top-down god view / reverse look-back. Use for scene multi-camera sheets.
Lighting 4: point light (small source, strong contrast, cinematic) / front light (clean, shadowless, product) / backlight (rim glow, dreamy, dark foreground, emotional) / Rembrandt (triangle shadow, sculpted, quiet).
Focal lengths 5: 16mm ultra-wide epic / 35mm humanistic narrative / 50mm standard portrait no distortion / 85mm classic portrait background compression / 135mm telephoto close-up bokeh emotion.
Short-film 4 styles: game CG (3D render, high-precision modeling feel, DOF) / photorealistic (pore texture, natural imperfection) / 3D anime (donghua cel shading, smooth skin) / 2D anime (hand-drawn lines, Shinkai color).
30 style commands extend the style axis: miniature/giant/miniature world/wasteland/frozen/underwater/candy/future/LEGO/paper layering/pixel/low-poly/clay/sketch/blueprint/wireframe/neon/cyberpunk/isometric/toy/mecha figure/dollhouse/cutaway/exploded view/glass/metal/crystal/weather/time travel/aging. Cutaway/exploded/wireframe/blueprint/isometric go to modeling reference; pixel/low-poly/clay/LEGO to game assets.
Each card also carries photography tags where applicable: viewpoint + lighting + focal length.

## Prompt-writing reinforcement (adopted 2026-12-31, round-two learning, highest-weight batch)
- Sections carry jurisdiction: mark in the template what each section must not govern — no person adjectives in the lighting section, no mood words in the subject section, no new subject nouns in later sections (use position/pronouns for earlier ones). Labels and prohibition sentences stay in the template and are stripped before sending to the model; the body keeps only affirmative content (nouns inside prohibitions still enter the frame). On face drift, first scan later sections for a second "person", then touch weights. Action and camera are written separately: one action + one camera move per shot (one motion word + speed).
- Negative-prompt conflict check: keep only the 3-5 negatives that truly failed before. Translate each into "what picture it forbids", search the positive for the same concept (including degree words, e.g. half-closed eyes vs forbidding closed eyes); on conflict narrow the negative first, delete it if it cannot be narrowed. Naming a negative can summon the element back as deformed residue (shape/place/face); removing a named element means checking whether it dissolved, not proof it is gone. Constraint sections list "what does not move"; lighting is source + direction + change, not "cinematic".
- Weights and word order: coarse sweep step 0.15, fine 0.05, 4 seeds per step recording only target-present and face-drift counts; pick the lowest effective step, not the strongest. Low step absent + high step washing the face means no suitable weight — change the wording, do not force it. Without explicit weights, fronting the core word ≈ one coarse step, one verbatim repeat ≈ one fine step, two repeats cap. Keep acceptance denominators separate (target present, face drift, position correct counted apart).
- Three-tier card annotation (separate from the copy block): load-bearing sentences numbered + one failure symptom each; slots as [slot name with position: option list] + one bad example; free sentences get purpose + countable acceptance only, no example sentence. Required on featured cards, optional on ordinary ones.
- Generation list vs acceptance list (real-person skeleton): the generation list writes the picture; the acceptance list holds small markers (moles/earrings only in acceptance, preventing proliferation). Real-person feel: 2-3 flaws per shot, bound to motion, layered by shot size (long shots use silhouette layer only); imaging layer writes defects (slight wide-angle distortion / slight overexposure / shadow noise / no skin smoothing, no sharpening); camera writes trajectory, not feeling; hands get a clear task with a landing point, never floating.

## Detail budget, dual-version relation and library engineering (adopted 2026-12-31, round-two learning, high-weight batch)
- Quantity anchors and detail budget: count variables, not total length. The subject section is locked verbatim and costs no budget; the action section caps at one main action and one prop; the lighting section keeps only direction and color temperature. Three quantity anchors: length as endpoint + visible state (reference objects only from existing body landmarks); count as total + distribution, with count-correct and position-correct recorded separately; intensity as visible traces (strong light: sharp shadow edges, small highlights; weak light: blurred edges, shadow noise). Visible states must be verifiable in the frame's central area. Coarse before fine: first pass locks only aspect/duration + protagonist anchors + the single action; once positions and eyelines are right, add one element at a time.
- Dual-version relation: the detailed version is the spec sheet; only scheduling sentences are extracted to feed the model. Cut versions carry the spec version number; when the spec changes, old cuts are voided, not patched (kept with a void date). Beats write order, not exact seconds; shot size writes screen-share proportion.
- Action causal density: read adjacent beats as "because… therefore…"; if it does not connect, demote to secondary. Main/secondary action division is explicit; swallowed beats are accounted per beat, not per second.
- Card acceptance line: every card carries an acceptance line naming which numbers to check after generation (screen share / grayscale landing / scale references), on the same layer as the three-tier annotation and separate from the copy block.
- Library engineering fields (fixed before transplant starts): Markdown + YAML frontmatter is the master; indexes are rebuildable, never hand-written on both sides. Enums are fixed small vocabularies; stable IDs only grow, never change; trigger words go into index lines separately; indexes organize by use scenario, not source. Collection acceptance counts real uses, not stock, reporting zero as zero; on intake, write who opens it next and when, bound to an existing action; freeze new intake when untested stock exceeds its cap; gather 10-20 retrieval probes before expanding to verify recall.
- Two-pass method: first pass intuition decides where to stop (which second/frame); second pass checklist only vetoes hard flaws, never changes tone. The cover test separates intuition from habit (does removing it lose information or only reassurance?).

## Category skeleton table (completed 2026-12-31, refined per category during transplant)
Fit the skeleton first, then fill slots; section order fixed, jurisdiction per the section rules:
- Game assets: single subject + facing/screen share → material and wear → light direction/temperature → background isolation (solid/transparent intent) → parameters; negatives against multiples, fusion, text.
- Illustration/cards: identity anchors ≤3 → pose and eyeline → costume layers → mood lighting → frame whitespace; semantic payload stays out of generation.
- Weapons/artifacts: silhouette → material and ornament → light treatment (refraction/highlight/ambient glow, not a glowing core) → layout (diagonal full weapon / atlas multi-view); negatives against duplicates and deformed edges.
- Effects/skills: origin point → spread direction and landing → sequence → density distribution (dense center, sparse edge) → alignment with main light; negatives against covering face or markers.
- Materials/textures: base material → texture scale and direction → roughness/reflection → seamless tiling intent → neutral lighting; negatives against seams, perspective, objects entering frame.
- Character/scene modeling three-view: master anchors → front/true-side/back coordinates → proportion numbers → color-card values → must-not-appear list.
- Real-person photography: identity anchors → action and hand landing → imaging-layer defects → flaws bound to motion → acceptance-list small markers.
- Animation storyboard: shot size screen share → fixed scheduling layer → performance three beats → light direction → seam points.
- Game CG video: six sections (subject/action/camera/light/style/constraints) with clear jurisdiction, one action and one camera move per shot, anchors ≤3.
- Camera language: viewpoint (eye-level/low/high/over-shoulder) → focal length → lighting direction and temperature → depth of field → one camera-move word + speed.

## Anime Studio Styles (2026-01-01)
- Demon Slayer / ufotable: bold ink outlines, ukiyo-e pattern effects (water/flame/lightning made tangible), vivid saturation, Taisho-era mood.
- Jujutsu Kaisen / MAPPA: rough linework, dark palette, cursed-energy smoke, modern city, cinematic framing.
- Attack on Titan: thick outlines, realistic proportions, painterly sky, oppressive epic mood.
- Makoto Shinkai: ultra-detailed backgrounds, luminous blue sky and cumulonimbus, backlight transparency, film color, youthful melancholy.
- Studio Ghibli: hand-painted watercolor, soft palette, pastoral nature, rounded characters, healing fairy tale.
- Kyoto Animation: refined drawing, delicate light, slice-of-life healing, careful hair highlights.
- BONES: fluid action, exaggerated perspective, hot-blooded shonen.
Note: studio/IP styles borrow technique only; prompt cards use technique descriptions, never original character names.
- Detailed video prompt cards must include [Storyboard Timing] (second-by-second shot scale + action) and [Camera] (push/orbit/tracking/whip-pan transitions/slow-motion beats), not only subject/environment/lighting.
