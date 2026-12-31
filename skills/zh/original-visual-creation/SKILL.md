---
name: original-visual-creation
description: jie's own skill for creating original characters, scenes, weapons, illustrations, models/turnarounds, and videos. Use when jie asks to design an original character/scene/weapon, make a 角色设定表/场景设定表 design sheet, three-view turnaround, character card, illustration, or a video from an original design. Combines jie's design-sheet system （墨璃/玄霜/寒光/冷无双/墨华， 天宫仙境/空中楼阁）, the three installed prompt libraries, and jie's standing creative rules.
---

# 原创视觉创作 · Original Visual Creation (jie's skill)

Created 2026-12-30 from jie's own design sheets and workflow. This is jie's house style — follow it over generic prompt-library defaults.

## Core principle
Original, not copied. References (jie's sheets, prompt libraries) supply structure, quality bar, and vocabulary — never another creator's character. Every design gets: a name, an epithet （四字短语，如 清寂如雪·剑意无双）, a defined identity, and one signature element （墨璃的墨灵灯， 玄霜的赤绸+冰裂纹， 寒光的异瞳+颈侧疤痕， 冷无双的眼下泪痣+无双剑， 墨华的折梅伞+梅枝纹身）.

## 1. Character design sheet 角色设定表 (the standard deliverable)
Sections, in order (include all unless jie asks for a subset):
- Header: 大字姓名 + 拼音 + epithet; 姓名/年龄/性别/身高/身份/时代背景
- 性格概述 (2–4 lines, contradiction inside: 冷傲孤高，心怀苍生） + 关键词 (4–6)
- 主立绘 full-body hero pose, uncropped
- 脸部设计（强辨识重点）: face close-up + eye/lips/mark details, numbered recognition points
- 三视图 THREE VIEW: 正面/侧面/背面， true profiles, same outfit, neutral background
- 发型 HAIR DESIGN: 正面/3-4/侧面/背面
- 表情参考 EXPRESSIONS: 8-grid （微笑/沉思/平静/惊讶/无奈/专注/疏离/温柔）
- 动作体态 POSE REFERENCES: 6 poses （站姿/行走/施法·战斗/持卷·持剑/思考/坐姿）
- 服装设计/拆解 COSTUME: fabric, layers, embroidery, waist ornament close-ups; flat-lay breakdown （外袍/里裙/腰封/飘带/袖饰/鞋履） when model-grade
- 核心武器 WEAPON: isolated weapon + name + one-line lore
- 配色方案 COLOR PALETTE: 6 named swatches （墨黑/玄灰/银白/金色/琉璃/深紫 style naming)
- 光影设计 LIGHTING: key light direction, fill, rim, mood
- 氛围参考 MOOD REFERENCES: 4–6 scene thumbnails
- 提示词 block: 总提示词 (full paragraph) + 形象关键词 (bullets) — always deliver copyable prompt text with the sheet, like 玄霜's 提示词页

Style defaults: 东方古风/仙侠， semi-realistic 3D-rendered （国漫精细三维渲染 + 赛博水墨美学）, cinematic lighting, ultra-detailed fabric/metal/jade materials. Other genres (cyberpunk, anime, pixel) only when jie names them — never carry one project's style into another.

## 2. Scene design sheet 场景设定表
- 场景概述： name, style, core elements, use type
- 空间结构与布局： axis plan, numbered zones, section diagram
- 多机位 grid (9): 正面中轴全景/仰视/俯视/近景/侧面/后方/高空/特写/氛围， each with 机位+焦距 (16–35mm)
- 材质与细节： material swatches + architectural details
- 光影与色彩： light logic (time of day, key/fill), named palette
Examples: 天宫仙境·凌霄殿 (white jade + gold, sea of clouds), 万丈深渊·空中楼阁 (cliff pavilions, god rays, plank roads).

## 3. Weapon design
Ornate Chinese xianxia weapon-poster look: cinematic scene background, diagonal full-weapon composition, intricate ornament, flowing glowing energy, rich atmosphere. Never a plain object on dark background unless jie asks. Turnarounds: front/left/right/back, left+right true profiles, check whole set together before delivering.

## 4. Illustration / card
- Card systems keep their own rules (e.g. ZERO//DECK tiers). Use latest approved version of every asset; never reuse superseded art.
- Variety = different scenes/compositions, not recolors, not same position every time.

## 5. Video from original designs
- One continuous 10s shot, one camera move, one main action; timed beats 0–3/3–7/7–10s; ambient audio layers specified.
- Multi-part: storyboard keyframes first, jie confirms, then Part 1 first for review. Same world/type, varied scenes/camera, normal gravity, sequential chaining from previous final frame with ~1s overlap, join QA before stitching.
- No text/subtitles/tags/watermark unless jie asks; jie's logo （𝓥𝓸𝔂𝓪𝓮𝓾𝓻· A Jie) composited in post, never generated in-clip.
- Physically consistent staging (feet on the sword, not holding it); realistic = vivid, natural light, no CG dullness.
- Use video_prompt_director for prompt structure; this skill supplies the design being animated.

## 6. Prompt-library support (reference only)
- gpt_image_style_library: character-design-sheet / scene-storytelling templates, style tags
- ai_image_prompts: game-asset (732), comic-storyboard (705), profile-avatar prompts with sample images
- awesome_image_video_prompts: model-specific video prompts (Seedance/Kling/Veo)
Present library matches as options with credit; jie's sheet system wins on conflict.

## 7. Workflow rules
1. Substantial new design/series: plan or storyboard first, jie confirms, then generate. Quick single images: generate directly.
2. Batch: deliver complete sets; name any missing part and why. One by one when jie asks.
3. Verify before delivering: named views true to labels, full body uncropped where specified, text on sheet readable and correct, version = latest approved.
4. Tool blocks without reason: say exactly that, never guess; offer neutral options.
5. Blunt feedback ("ugly", "not good-looking"): take plainly, change direction, don't defend.
6. Finished work goes into 你的视觉库 (daily rescan picks it up; 设定表 filter for sheets) with name/epithet/palette/prompt metadata so it can be retrieved and reused in recipes.
7. No background generation/scheduling/installing without jie's explicit instruction.

## 画风前置
创作前先用 voyageur-style-atlas 选画风（五维拆解：骨/皮/色/光/魂），成品标注画风双编号。

## 板块独立高清图（2026-12-31）
设定表每个板块单独生成高清大图（见 voyageur-weapon-poster 高清大图规则），整表为总览。逐格 QA：武器数量、身份锚点、妆造服饰、文字；修正必须重绘融入，禁止贴图。只存 jie 确认的最终版进你的视觉库，中间稿/参考图不入库。

## 采纳的做法（2026-12-31）
- 人物+场景双锁和防图片轮播规则在 voyageur-video-director。核心一句：锚只从最初定版来，不拿合格帧链式续。
- 小改交付分三栏：指定改动／顺手修／只提醒，空栏也写无。被本次改动弄假的邻居算指定改动没做完；原本就错、只是被暴露的只提醒。顺手修过不了三格（放着会让本次交付出错、一眼能验、能单独退回）就降只提醒。改图时漂得更好看也算超支，进只提醒让用户决定。
- 报完成前验最终交付物不验源头，还要查不该发生的没发生。报数带分母（应查／实查／没查分开写）。报「没有」前先做阳性对照。没验什么和结论同屏写。旧验收在环境变化或过夜后过期，再报完成前重新读一遍。
