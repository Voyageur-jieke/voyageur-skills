---
name: voyageur-prompt-hunter
description: Take reference prompts from the user's local libraries, extract their structure and technique, then rewrite and optimize them into the user's own Voyageur prompt library in the user's style and specs. Use when the user wants prompt inspiration, a prompt for a subject, or to convert reference prompts into their own.
---

# Voyageur Prompt Hunter (optimize-and-ingest edition)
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
- Other people's characters, brands, and IP are not carried over; only technique and structure are borrowed.
- GPL-3.0 sources (awesome-image-video-prompts): borrow structure/technique and rewrite only; never copy and redistribute whole passages.
- When optimizing in batches, show the user one image / one prompt at a time for confirmation; ingest only after confirmation.
- The optimized version must carry no less information than the original: write in sections [Subject] [Opponent/secondary subject] [Environment] [Lighting] [Specs], detailed down to pose, fabric state, expression, and particles; always include negative prompts (Chinese and English), with targeted error prevention (extra weapons, guard deformation, fingers, modern elements, etc.).
- Stylized 3D clay recipe: stylized 3D clay render + smooth sculpted + matte; fingerprint/photograph turns it into a real object, ultra detailed turns it into a refined figurine — avoid both (verified across three versions, 2026-12-31).
- Keep all categories (the user, 2026-12-31): not only guofeng — real-person selfies / product / social media are all needed; remove only the sensitive category (minors, nudity/pornography, celebrity face-swaps). Prompts are reference structure only; the concrete style is redesigned per the user's direction at the time.
- Sensitivity standard (clarified by the user, 2026-12-31): sensitive = political content (political figures / elections / propaganda, etc.) — remove those; keep all other categories as reference, restyling per direction.
- Election-poster templates are also removed (the user confirmed 2026-12-31 that they are a problem); all 52 political items are removed with no relaxation.

- Card format: English block first (prompt + negative in one code block), Chinese block second (prompt + negative in one code block); never interleave EN/CN, so users copy in one click.
- Each card has Concise and Detailed versions in both languages: English block (Concise code block, Detailed code block), then Chinese block (concise, detailed). Concise keeps all key elements tight; Detailed is structured [Subject][Environment][Lighting][Specs].
