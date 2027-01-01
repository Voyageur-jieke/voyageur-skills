---
name: original-visual-creation
description: 用户的 own skill for creating original characters, scenes, weapons, illustrations, models/turnarounds, and videos. Use when 用户 asks to design an original character/scene/weapon, make a 角色设定表/场景设定表 design sheet, three-view turnaround, character card, illustration, or a video from an original design. Combines 用户的 design-sheet system （墨璃/玄霜/寒光/冷无双/墨华， 天宫仙境/空中楼阁）, the three installed prompt libraries, and 用户的 standing creative rules.
---

# 原创视觉创作 · Original Visual Creation (用户的 skill)

Created 2026-12-30 from 用户的 own design sheets and workflow. This is 用户的 house style — follow it over generic prompt-library defaults.

## Core principle
Original, not copied. References (用户的 sheets, prompt libraries) supply structure, quality bar, and vocabulary — never another creator's character. Every design gets: a name, an epithet （四字短语，如 清寂如雪·剑意无双）, a defined identity, and one signature element （墨璃的墨灵灯， 玄霜的赤绸+冰裂纹， 寒光的异瞳+颈侧疤痕， 冷无双的眼下泪痣+无双剑， 墨华的折梅伞+梅枝纹身）.

## 1. Character design sheet 角色设定表 (the standard deliverable)
Sections, in order (include all unless 用户 asks for a subset):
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

Style defaults: 东方古风/仙侠， semi-realistic 3D-rendered （国漫精细三维渲染 + 赛博水墨美学）, cinematic lighting, ultra-detailed fabric/metal/jade materials. Other genres (cyberpunk, anime, pixel) only when 用户 names them — never carry one project's style into another.

## 2. Scene design sheet 场景设定表
- 场景概述： name, style, core elements, use type
- 空间结构与布局： axis plan, numbered zones, section diagram
- 多机位 grid (9): 正面中轴全景/仰视/俯视/近景/侧面/后方/高空/特写/氛围， each with 机位+焦距 (16–35mm)
- 材质与细节： material swatches + architectural details
- 光影与色彩： light logic (time of day, key/fill), named palette
Examples: 天宫仙境·凌霄殿 (white jade + gold, sea of clouds), 万丈深渊·空中楼阁 (cliff pavilions, god rays, plank roads).

## 3. Weapon design
Ornate Chinese xianxia weapon-poster look: cinematic scene background, diagonal full-weapon composition, intricate ornament, flowing glowing energy, rich atmosphere. Never a plain object on dark background unless 用户 asks. Turnarounds: front/left/right/back, left+right true profiles, check whole set together before delivering.

## 4. Illustration / card
- Card systems keep their own rules (e.g. ZERO//DECK tiers). Use latest approved version of every asset; never reuse superseded art.
- Variety = different scenes/compositions, not recolors, not same position every time.

## 5. Video from original designs
- One continuous 10s shot, one camera move, one main action; timed beats 0–3/3–7/7–10s; ambient audio layers specified.
- Multi-part: storyboard keyframes first, 用户 confirms, then Part 1 first for review. Same world/type, varied scenes/camera, normal gravity, sequential chaining from previous final frame with ~1s overlap, join QA before stitching.
- No text/subtitles/tags/watermark unless the user asks; the user's logo （𝓥𝓸𝔂𝓪𝓮𝓾𝓻· A Jie) composited in post, never generated in-clip.
- Physically consistent staging (feet on the sword, not holding it); realistic = vivid, natural light, no CG dullness.
- Use video_prompt_director for prompt structure; this skill supplies the design being animated.

## 6. Prompt-library support (reference only)
- gpt_image_style_library: character-design-sheet / scene-storytelling templates, style tags
- ai_image_prompts: game-asset (732), comic-storyboard (705), profile-avatar prompts with sample images
- awesome_image_video_prompts: model-specific video prompts (Seedance/Kling/Veo)
Present library matches as options with credit; 用户的 sheet system wins on conflict.

## 7. Workflow rules
1. Substantial new design/series: plan or storyboard first, 用户 confirms, then generate. Quick single images: generate directly.
2. Batch: deliver complete sets; name any missing part and why. One by one when 用户 asks.
3. Verify before delivering: named views true to labels, full body uncropped where specified, text on sheet readable and correct, version = latest approved.
4. Tool blocks without reason: say exactly that, never guess; offer neutral options.
5. Blunt feedback ("ugly", "not good-looking"): take plainly, change direction, don't defend.
6. Finished work goes into 你的视觉库 (daily rescan picks it up; 设定表 filter for sheets) with name/epithet/palette/prompt metadata so it can be retrieved and reused in recipes.
7. No background generation/scheduling/installing without 用户的 explicit instruction.

## 画风前置
创作前先用 voyageur-style-atlas 选画风（五维拆解：骨/皮/色/光/魂），成品标注画风双编号。

## 板块独立高清图（2026-12-31）
设定表每个板块单独生成高清大图（见 voyageur-weapon-poster 高清大图规则），整表为总览。逐格 QA：武器数量、身份锚点、妆造服饰、文字；修正必须重绘融入，禁止贴图。只存 用户 确认的最终版进你的视觉库，中间稿/参考图不入库。

## 采纳的做法（2026-12-31）
- 人物+场景双锁和防图片轮播规则在 voyageur-video-director。核心一句：锚只从最初定版来，不拿合格帧链式续。
- 小改交付分三栏：指定改动／顺手修／只提醒，空栏也写无。被本次改动弄假的邻居算指定改动没做完；原本就错、只是被暴露的只提醒。顺手修过不了三格（放着会让本次交付出错、一眼能验、能单独退回）就降只提醒。改图时漂得更好看也算超支，进只提醒让用户决定。
- 报完成前验最终交付物不验源头，还要查不该发生的没发生。报数带分母（应查／实查／没查分开写）。报「没有」前先做阳性对照。没验什么和结论同屏写。旧验收在环境变化或过夜后过期，再报完成前重新读一遍。

## 采纳的做法，第二批（2026-12-31）
- 技能落地：装上、读过不算学会。真出口来过、第一步真的变了、失败样子事先写清可降级，才算落地。待实测按出口次数到期不按日历，分母记出口、改变、误触发、被挤掉，零也报。触发词写动词加产物，不写工具名。五个拦截点：准备说做不到、同事失败两次、交付打折、数字对不上、说完成前对账。被提醒补用单独计数。新流程当天用最口语说法真叫一次，叫不醒改触发词。一条规矩压三行：触发场景、第一手加停手条件、失效或复查条件。触发词双份，用户当场会说的原词加任务物件词，再加一个像但不用的反例。过期只摘触发不删历史，旧触发退场。
- 联动自检：改前反向搜旧值，分源头、派生、展示、结论句。搜不到旧值的联动单列：排位话、相对时间词、会自己跑的载体、编号交叉引用。交付报应改、已改、故意保留、验不了四数，验不了标显形时刻与触发信号。列谁还会再写这一处、谁会读这个值。
- 交付物变样：先问打开后干什么，只看、编辑还是转发打印，不问软件名，三种不交同一份。一页试样探针走同生成路径同入口。最终链接原样点一次，用未登录身份验。未验格写具体到页和动作，并跟文件走。
- 先报坐标：切换对象、权限升档、不可逆前报坐标并现读一个指纹并排对，条目数、最后一项、修改时刻，加负坐标说明不是旁边那个像的。查不到的结论带坐标，在哪、用什么条件查是空的。只提醒栏带自己的坐标。
- 参考图：动手前写学哪格、明确不学哪格、冻结哪几格含容差，验收先看不学与冻结有没有偷跟进来。问最怕学走什么。验收句写成能判对错，写不出先做小版只验一格。
- 汇报：删只证明没偷懒的自证句。没办完的欠账句不删，卡在哪、还欠什么、下一步归谁。能自己定的定完只报结果，不把可撤回选择递回去问。长任务四格汇报，做到哪、卡在哪、还差谁一步、下次检查绝对时刻，末尾明写用户现在要不要做事。卡点分等外部、等用户、自己能解。
- 短指令：先查再问，很多歧义只读查现状就塌了。歧义改对象比改程度更该先停。停的方向先按停、启动方向先问，停只停被点名的那件。先做时假设跟结果第一行同行，按哪种理解、动哪个对象、回哪个词只改哪一格，再带一句不做什么。短肯定只绑眼前这一版，不给默认口径续命。

## 采纳的做法，第三批（2026-12-31 第二轮学习，最高权重）
- 分段带管辖、标签禁令只留模板发模型摘掉、正文只留肯定内容；脸漂先扫后段第二个「人」。
- 负面词只留真翻过车 3-5 条，做正负打架检查；约束写「什么不动」，光线写来源方向变化。
- 权重粗扫 0.15 细扫 0.05、4 种子两数、最低有效档；无权重时前置≈粗扫、重复一次≈细扫、两次封顶；验收分母分开数。
- 提示词卡三档标注与复制块分离：承重句编号+失效症状、槽位带位置+坏例子、自由句只给目的+可数验收。
- 生成词/验收词双清单，小标记只进验收；真人成像层写缺点，瑕疵绑动作按景别分层。
- 文戏调度层写死、表演层三拍、峰值可观察到达点+退出条件、台词计时、闭嘴可观察句。
- 语义载荷（T 标星级卡名文字数字）不进生成段，靠保真或后期合成，逐字逐色核。
- 防漂先看形状（同向漂删文字、各漂各的砍密度、脸稳动作乱拆动作），最小提示词序贯 2+2，参考图写失效签名。
- 角色三视图固定验收顺序：剪影比例→左右坐标→闭合背面正本→发长锚→吸色→不该出现清单；未出现机位记未验。

## 采纳的做法，第四批（2026-12-31 第二轮学习，高权重）
- 量锚点三类（长度终点/数量分布/强度痕迹）+细节数变量不数总长，先粗后细一次加一要素。
- 详细版是规格书、喂模型摘调度句，砍版带版本号作废不打补丁；节拍写顺序，景别写占屏比例。
- 锚点每镜≤3、锁定物超 3 先拆、资产只喂当镜；不变栏逐字复制，冲突先删文字侧。
- 变量预算一张表（运镜/人物/反射面/口型/锁定状态），尾帧裁切插值，无结构区抽中点帧，崩点五列台账。
- 拆段拆在落点，先验正确性再验一致性，接缝前后帧四项对照。
- 参考图故意冲突探针：两图一致跑通不算证据，冲突探针+无声明组+交换图序组，静帧过再上视频，判定线开跑前写死，结论带景别档和保质期；分工外内容源头裁掉遮住。
- 廉价感诊断顺序：灰度大形→占屏分离→光色温分离→收主色→粒子最后；占屏坐标进分镜表，尺度参照核人门树屋。
- 整组 QA：整体原寸→接合部→与资料并排→项目表；只有 1 张基准时通过记假通过不记合格；判定三分为合格/不合格/未判定，未判定不算合格，局部重绘判定回查范围外。
- 派活单/回执：锁死栏写验收帧，放权栏回执报实际选择，停手条件两条写明，规格格齐全，声音单独验。
- 提示词库工程：frontmatter 正本、枚举小词表、编号只增不改、索引按使用场景、验收看使用次数零报零、扩库前检索探针。

## 采纳的做法，第五批（2027-01-02 第三轮学习，待实测）
视频细则见 voyageur-video-director 第三轮节，开发细则见 voyageur-dev-spec 第 8 节；通则浓缩：先漏后认、配乐主锚、空间预演四数容差、站位不算身份锚、视角可见性筛子句、特效消散顺序、遮罩转场参数、未声明脸清理、出戏秒点先行、动效意图表、编号标记反转重数、派判断/派执行分界、锁脸分漂移变妆、同病因两次停手、派单票五栏、探针判据、多入口单源头同步、改版保全清单。
