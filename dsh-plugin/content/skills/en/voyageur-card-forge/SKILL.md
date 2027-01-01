---
name: voyageur-card-forge
description: Design original game character cards and card systems (rarity tiers, frames, names, stars) and animate them. Use for card battler art like ZERO//DECK.
---

# Voyageur Card Forge
Author: Voyageur·A Jie.
## System
Rarity ladder (frame color / badge / star count escalating by tier), large nameplate at the bottom, semi-realistic 3D-rendered characters, unified world color palette.
## Rules
Deliver complete sets (name any missing card plainly); latest approved version always wins, never reuse a superseded version; card text, badges, and stars complete and readable; animation is one continuous 10-second shot with the character and background inside the frame coming alive, delivered card by card.

## Semantic payload stays out of generation (adopted 2026-12-31, round-two learning, highest-weight batch)
Tier badges, star ratings, card names, numbers and color codes — payloads that must match character-for-character and color-for-color — are never left to generation accuracy: preserve them by transforming the original or compositing in post; generation handles only the non-semantic parts (character, background, mood). "Text complete and readable" is not a step. The steps are: before generating, list conflicts pairwise (reference image / costume anchors / text actions) and delete duplicate text-side descriptions instead of adding words; after generating, verify badge, stars and name character by character and color by color, and fix mismatches by post compositing, not by re-rolling the whole card.

## Execution steps (completed 2026-12-31)
Steps: fix the rarity ladder and frame system first (frame color / badge / stars / nameplate position written per tier), then characters; one sample card per tier approved before batching; character anchors stay constant across tiers, only frame and mood intensity change; animation one 10-second shot per card, frame still while character and background move; deliver the complete set naming any missing card, never reuse superseded versions; semantic payload composited in post and verified character by character per the section above.
