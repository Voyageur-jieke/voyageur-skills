---
name: voyageur-scene-sheet
description: Create original scene design sheets with a 9-camera grid, spatial layout, materials, and lighting/color logic. Use for original environments for illustration/video. Derived from the user's Heavenly Palace · Lingxiao Hall · / Abyss · Sky Pavilion · sheets.
---

# Voyageur Scene Multi-Camera Sheet
Author: Voyageur·A Jie.
## Output
Scene overview (name / style / core elements / use); spatial structure and layout (axis / numbered zones / section view); 9-camera grid: front axis / low angle / high angle / close shot / side / rear / aerial / close-up / mood, each annotated with camera position + focal length 16–35mm; material and detail swatches; lighting and color (time of day / key light / fill light / named palette); scene master prompt + per-camera prompts (copyable).
## Rules
Spatial logic must be self-consistent with normal gravity; architecture stays consistent across all camera angles of the same scene; when serving video, annotate the recommended camera-movement path.

## Multi-camera consistency acceptance (adopted 2026-12-31, round-two learning, high-weight batch)
Landmarks carry coordinates (relative position + screen share), cross-checked across camera positions; back/reverse-only information is listed as its own master bound to a version number; main light direction and color card carry numbers (angle / color temperature / main color values), identical across positions; positions not shown are recorded as unverified, never passed. Inspection order: whole at native size → joints → side-by-side with references → item table; for sets, side-by-side first → one by one → side-by-side again.

## Execution steps (completed 2026-12-31)
Steps: fix spatial structure and the landmark coordinate table before generating; all nine camera positions share the same landmark table and main-light numbers, changing only position and focal length; every position also as its own HD large image, the nine-grid as overview only; when serving video, mark recommended camera paths and seam points; before delivery verify the whole set by multi-camera consistency acceptance, unseen positions recorded as unverified.
