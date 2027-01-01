<p align="center">
  <img src="assets/banner.svg" alt="Voyageur Skills · Voyageur 提示词工坊" width="100%" />
</p>

<p align="center">
  <a href="https://www.deepseek.com/"><img alt="DSH" src="https://img.shields.io/badge/DSH-%5E0.4.0--rc.2-2F4A6B?style=flat-square" /></a>
  <img alt="Version" src="https://img.shields.io/badge/version-0.2.1-D79A45?style=flat-square" />
  <img alt="Skills" src="https://img.shields.io/badge/skills-10-1E7F7A?style=flat-square" />
  <img alt="Prompt cards" src="https://img.shields.io/badge/prompt_cards-73-1E7F7A?style=flat-square" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-2F4A6B?style=flat-square" />
</p>

<p align="center">
  <a href="#安装"><img alt="安装使用" src="https://img.shields.io/badge/安装使用-立即安装-D79A45?style=flat-square" /></a>
  <a href="#界面预览"><img alt="功能预览" src="https://img.shields.io/badge/功能预览-界面示意-1E7F7A?style=flat-square" /></a>
  <a href="#快速开始"><img alt="快速开始" src="https://img.shields.io/badge/快速开始-使用方法-2F4A6B?style=flat-square" /></a>
  <a href="说明书.md"><img alt="开发文档" src="https://img.shields.io/badge/开发文档-说明书-2F4A6B?style=flat-square" /></a>
  <a href="#开发与交接"><img alt="更新日志" src="https://img.shields.io/badge/更新日志-v0.2.1-1E7F7A?style=flat-square" /></a>
</p>

> [!NOTE]
> 这是 **DeepSeek Harness（DSH）** 插件 `dsh-voyageur-skills` v0.2.1。安装后提供 9 个 Voyageur 创作技能、一个 73 张双语提示词卡的检索技能，以及可视化交互层「Voyageur 提示词工坊」。纯离线、零运行时依赖。

## [INTRO] 简介

**Voyageur 提示词工坊**把已有的 Voyageur Skills 和提示词卡接进 DSH 输入框：

- 输入一句很短很模糊的话，点一下 `✦ 提示词优化`；
- 插件按现有 Skill 规则调用模型，把短句扩写成结构化提示词，或把长草稿整理清楚；
- 先看对比结果，再决定**替换输入框、追加到末尾、复制、重新生成或撤销**；
- 打开「提示词工坊」页面，可以从 9 个 Skill 入口和 73 张提示词卡里找模板、一键注入，也可以保存自己的模板。

**规则正本仍然是你的 Skill 和提示词卡。** 插件不另写一套视频、角色或武器规则；以后调整 Skill 文档，优化器会直接使用新规则。

> 提示词工坊是一个「入口 + 调度 + 展示 + 回填」层。它不会直接生成图片或视频，也不会改写公开仓库根目录的原创内容。

## [FEATURES] 能做什么

| 能力 | 说明 |
|---|---|
| `✦ 提示词优化` | 在输入框工具行左侧一键优化当前草稿。自动匹配现有 Skill；无法判断时先让你选，不擅自编造 |
| 短句骨架扩写 | 默认 20 字符以内的输入走扩写模式：保留原文锚点，把风格、配色、构图、镜头等模型补全项单独标注为「AI 默认补全」 |
| 长草稿整理 | 超过阈值的输入只整理结构、补全输出格式与验收标准，不改变原意，不新增设定 |
| 预览与回填 | 原文 / 优化结果对比卡片；`替换`、`追加`、`重新生成`、`复制`、`撤销`。模型失败或输出异常时原文不受影响 |
| 可确认的澄清项 | 「仍需确认」不再是纯文字：每条问题提供可点击选项和自定义回答输入框；填好后点「按回答重新生成」，把回答作为硬性约束重写，已确认的问题不再重复询问 |
| 视频时间轴 | 遇到视频意图或「10 秒 / 30 秒」等时长时按 `voyageur-video-director` 现有规则输出带时间轴的分镜提示词，不另写规则 |
| 内置模板库 | 来自 9 个 Skill 入口 + 73 张双语提示词卡，共 82 条；支持搜索和分类筛选，点击注入输入框 |
| 我的模板 | 把当前草稿保存成模板；支持新增、编辑、复制、删除；保存到 DSH 主机端插件数据目录 |
| 轻量统计 | 优化次数、模板使用次数、输入/输出 Token、平均耗时；提供打开「上下文洞察」（`dsh-context`）入口，不重复实现完整仪表盘 |
| 深浅色适配 | 使用 DSH 主题变量，跟随现有界面明暗主题 |
| 纯离线内容 | 技能和提示词卡来自包内 `content/` 快照；安装后无需访问 GitHub 即可加载 |

**语言**：`language` 可选 `zh`（默认）或 `en`，影响加载的 9 个上游技能与优化提示词文案；73 张提示词卡始终中英双语可检索。切换后重新加载插件。

## [WORKS] 工作流程

```text
你在输入框写草稿
        │
        ▼
点击 ✦ 提示词优化
        │
        ▼
Host 读取当前草稿 → 路由到现有 Skill（不确定时让你选）
        │
        ▼
将 Skill 原文 + 相关提示词卡 + 你的草稿交给模型
        │
        ▼
返回结构化结果：优化正文 / 你的原意锚点 / 默认补全项 / 待确认问题 / 使用哪个 Skill
        │
        ▼
Client 显示对比卡片 → 你决定替换 / 追加 / 重试 / 复制 / 撤销
        │
        ▼
草稿停在输入框，由你确认并发送
```

- **不会自动发送或替你提交**：所有替换/追加都需要你点按钮，发送仍由你完成。
- **不确定性会显式提示**：路由不明确时显示 Skill 选择卡片；模型补充的设定列入「AI 默认补全」；结果里的待确认问题提供可点击选项或自定义输入，并可「按回答重新生成」。

## [PREVIEW] 界面预览

<p align="center">
  <img src="assets/preview.svg" alt="Voyageur 提示词工坊界面示意图" width="100%" />
</p>

<p align="center"><sub>界面示意图（非实机截图）：实际布局与配色随 DSH 主题和版本变化。</sub></p>

界面由四部分组成：

1. **输入框工具行**：`✦ 提示词优化`、`模板` 快捷入口。
2. **优化对比卡片**：显示路由到的 Skill、原意锚点、优化正文、默认补全项、待确认问题和操作按钮。
3. **「Voyageur 提示词工坊」主页面**：模板库（内置 82 条）、我的模板（新增/编辑/复制/删除/注入）、统计。
4. **统计面板**：优化与模板使用计数、Token 消耗、平均耗时，以及打开 `dsh-context` 的入口。

## [GET STARTED] 安装

### 在 DSH 中安装

1. 打开 DeepSeek Harness 的 **插件 / Plugins** 页面。
2. 点击 **添加插件 / Add plugin**。
3. 选择 GitHub 子目录地址：

   ```text
   https://github.com/Voyageur-jieke/voyageur-skills/tree/main/dsh-plugin
   ```

   或选择本仓库的 `dsh-plugin` 子目录。
4. 安装后插件会立即激活；之后在对话技能目录中可以看见 10 个技能，输入框工具行出现 `✦ 提示词优化` 和 `模板`。

> 插件市场收录 PR 仍在等待审核；审核通过前请使用上面的 GitHub 子目录地址。插件标识：`dsh-voyageur-skills`；配置行 id：`voyageur-skills`；适配 DSH `^0.4.0-rc.2`。

### 配置（可选）

`cordis.patch.yml` 默认只有一个配置项：

```yaml
- insert:
    - id: voyageur-skills
      name: dsh-voyageur-skills
      config:
        language: zh
```

`language`：`zh`（默认）或 `en`。其他可选项写在 `config` 里：

```yaml
config:
  language: zh
  optimizer:
    provider: 你的 Provider ID
    model: 你的 Model ID
    maxTokens: 8192
    temperature: 0.4
    shortTextLength: 20
    timeoutMs: 120000
  storageDir: 可选的自定义主机端存储目录
```

- **辅助模型**：没有同时配置 `optimizer.provider` 和 `optimizer.model` 时，使用 DSH 当前默认模型选择；两者必须同时设置。
- `shortTextLength` 默认 20（范围 5–200）：不超过它走骨架扩写，超过它走整理结构。
- `maxTokens` 默认 8192（范围 512–8192）；`timeoutMs` 默认 120000（10 秒–5 分钟）。
- **模板与统计存储**：默认在主机端 `%DSH_HOME%\storage\voyageur-prompt-workshop\state.json`（未设置 `DSH_HOME` 时为 `~/.dsh/storage/...`），不使用浏览器 `localStorage`。`storageDir` 可改到自定义主机目录。

## [USAGE] 快速开始

### 一键优化

1. 在输入框输入草稿，例如：`一个动漫女性角色`。
2. 点击输入框工具行的 `✦ 提示词优化`。
3. 等待结果卡片：它会显示使用了哪个 Skill、你的原意锚点、优化正文和「AI 默认补全项」。
4. 点击：
   - **替换**：用优化结果替换输入框当前草稿；
   - **追加到末尾**：保留原文并把结果追加到后面；
   - **重新生成**：对同一原文再次调用模型；
   - **复制**：复制结果到剪贴板；
   - **撤销**：恢复优化前的输入框原文。

### 已验证的验收用例

| 输入 | 预期行为（由现有 Skill 与规则决定） |
|---|---|
| `一个动漫女性角色` | 路由到 `voyageur-character-sheet`；扩写为角色设定表/角色提示词结构；保留「动漫女性角色」锚点，画风、配色等作为默认补全 |
| `武器` | 路由到 `voyageur-weapon-poster`；扩写武器类型、材质、纹饰、比例等结构 |
| `一个在雪地里起舞的少女` | 路由到 `original-visual-creation`；兼顾人物动作与雪地场景，补全项可修改、可重生成 |
| `爬山视频10秒` | 路由到 `voyageur-video-director`；总时长严格 10 秒，按 Skill 规则输出带时间轴的分镜提示词 |
| `雨中漫步30秒` | 路由到 `voyageur-video-director`；按 Skill 规则输出 30 秒分镜，必要时拆成连续的短分段 |
| 一段约束明确的长草稿 | 走整理结构模式，不改变原意、不补造设定 |
| `优化一下` 等不明确请求 | 弹出 Skill 选择卡片，不自行猜测 |
| 模型报错 / 无可用模型 | 显示错误原因，输入框原文保持不变，不写入成功统计 |

> 离线测试 `scripts/workshop-test.mjs` 覆盖上表的 Skill 路由、长短模式与校验；本机 DSH 实际界面已验收「一个动漫女性角色」的优化、替换、撤销、模板与统计流程。具体生成文本随所选模型和 DSH 版本变化；视频与其余样例的真实模型输出仍建议由你实际点一次确认。

### 模板库与我的模板

- 在输入框工具行点击 `模板` 快速打开模板列表；或打开侧栏的 **Voyageur 提示词工坊** 页面。
- **内置模板**：9 个 Skill 入口 + 73 张提示词卡。可按分类筛选、关键字搜索；点击可将内容注入输入框，或交给优化器处理（以界面实际按钮为准）。
- **我的模板**：在「我的模板」区域新增模板（名称 + 内容），也可编辑、复制、删除。模板保存在主机端数据目录，不写入浏览器存储。
- 通过页面把模板注入输入框会累计模板使用次数。

### 统计与上下文洞察

「统计」区域显示：优化次数、模板使用次数、辅助模型输入/输出 Token、平均耗时。Token 为模型实际返回的 usage；未返回时显示 0，不代表没有消耗。

图 4 的完整上下文洞察仪表盘由你已安装的 `dsh-context` 提供。本插件只保留一个打开 `dsh-context` 的入口，不重复实现 Token、全局工具调用等复杂统计。若未安装 `dsh-context`，入口会提示先安装。

> 当前 DSH Web 契约没有公开、稳定的「发送前拦截并改写」入口，因此 v0.2.1 沿用**显式按钮优化 → 预览 → 手动替换/追加 → 手动发送**。原生发送前自动改写和原生提问卡片没有接入；优化器返回的待确认问题在结果卡片中变成可选择的选项或自由输入，并支持按回答重新生成。后续 DSH 若提供公开稳定入口，可在不改变现有手动流程的前提下接入。

## [SKILLS] 包含的技能

| Skill | 用途 |
|---|---|
| `original-visual-creation` | 原创视觉创作总纲：角色、场景、武器、插画与视频 |
| `voyageur-character-sheet` | 角色设定表：档案、标志性元素、三视图、8 种表情、6 种姿势、服装拆解、核心武器、总提示词 |
| `voyageur-scene-sheet` | 场景设定表：9 机位网格、空间布局、材质、光影与色彩逻辑 |
| `voyageur-weapon-poster` | 武器海报、正侧多视图设定、武器图鉴 |
| `voyageur-prompt-workshop` | 从参考提示词中提炼结构，改写成自己的 Voyageur 提示词卡 |
| `voyageur-video-director` | 把原创设定变成电影感视频提示词、时间轴分镜与多段系列方案 |
| `voyageur-card-forge` | 游戏角色卡与卡牌系统：稀有度、边框、名称、星级、卡牌动画 |
| `voyageur-style-atlas` | 画风图鉴：选画风、五维拆解，并套用到角色或场景 |
| `voyageur-dev-spec` | 开发规范：项目说明书、分卷、回档、跨 AI 交接 |
| `voyageur-prompt-library` | 插件生成，用于检索自带的 73 张双语提示词卡 |

- 当前内容快照：**98 个内容文件 / 73 张提示词卡 / 9 个分类 / 中英文各 10 个技能**。
- 每个上游技能在 `skills/zh/` 或 `skills/en/` 中有一份 `SKILL.md`，插件保留原文不改写。
- 提示词卡编号 `V-PROMPT-001` 到 `V-PROMPT-073`，每张含中英精简版、详细版与负面提示词。

## [BOUNDARIES] 边界与已知限制

- **不生成图片或视频**：只产出提示词、角色/场景/武器文字设定、分镜和卡牌方案；最终出图/出视频靠生图或视频模型。
- **不接管主模型对话**：提示词优化是一次独立辅助模型调用；结果进入输入框后，你仍可手动编辑，再发送给主模型。
- **辅助模型消耗**：每次点击优化/重新生成都会调用一次模型，可能产生 Token 消耗；没有自动优化开关，不会在后台自动调用。
- **不内置外部参考库**：仓库 `references/` 只有说明 README，不含实际参考视频或个人资料库；技能正文提到的 `workspace/your_files/references/...`、`ai-image-prompts` 等属于仓库外资料，不装也不影响加载。
- **中文措辞保留**：中文技能正文中的「用户的」等原文措辞保持原样，插件不改写。
- **无稳定发送钩子**：见上节；不拦截 DOM、不伪造原生提问卡片。
- **内容与代码的许可分开**：插件代码与新增文档为 MIT；原创技能/提示词卡内容的版权归 Voyageur·A Jie，随仓库以 MIT 发布；参考素材归原作者。若未来借用第三方代码，必须在 `THIRD_PARTY_NOTICES.md` 保留声明。

## [DEVELOPMENT] 开发与交接

- 工程正本：私人仓库 `Voyageur-jieke/voyageur-skills-plugin-backup`（需要权限）。
- 公开仓库 `Voyageur-jieke/voyageur-skills` 的 `dsh-plugin/` 是 Actions 自动同步的安装镜像，**禁止手改公开镜像**；公开仓库根目录的 `skills/`、`prompts/`、`references/`、`README.md`、`LICENSE` 是原创内容正本，由 Voyageur / Muse 维护。
- 修改前先读本目录的 [`说明书.md`](说明书.md)，其中包含现状、改动步骤、禁区、回档、交接区与 AI 协作规则。
- 贡献规则见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。提交前在 `dsh-plugin/` 运行：

  ```powershell
  node --check index.js
  node --check workshop.js
  node --check client.js
  node scripts\smoke-test.mjs
  node scripts\workshop-test.mjs
  ```

- 只改插件时不要动 `content/` 和 `snapshot.json`；如需刷新内容快照，由维护者从公开仓库根同步后重新生成，步骤见 `说明书.md` 第 ③ 节。
- 发布：推送私人仓库 `main`，在 GitHub Actions 手动运行 `同步 dsh-plugin 到公开仓库`（`.github/workflows/sync-public.yml`），再核验公开镜像。不要手动把改动的 `dsh-plugin/` 推到公开仓库。

## 更新日志

### v0.2.1（2027-01-02）

- 修复「仍需确认」只能看不能答的问题：预览里的每条问题现在都有可点击选项，也可以填写自己的回答。
- 新增「按回答重新生成」：把你的选择/输入作为硬性约束交给优化模型；回答过的内容不再重复询问，新结果仍先进入预览，不会自动替换或发送。
- 兼容旧版字符串问题输出；模型没给出选项时仍可填写自由回答。
- 原 9 个技能、73 张提示词卡、82 条内置模板与内容快照不变。

### v0.2.0（2027-01-02）

- 新增「Voyageur 提示词工坊」：输入框一键优化、长草稿整理、短句骨架扩写、预览对比、替换/追加/复制/撤销/重新生成、路由不明确时的 Skill 选择。
- 新增「提示词工坊」主页面：内置 82 条模板（9 Skill 入口 + 73 张双语提示词卡）、搜索与分类筛选、注入输入框、我的模板新增/编辑/复制/删除。
- 新增主机端模板存储与轻量统计：优化次数、模板使用次数、Token、耗时；提供打开 `dsh-context` 的入口。
- 新增 `LICENSE`（MIT）、`CONTRIBUTING.md`、界面示意图和本 README 排版；增加离线 `workshop-test.mjs`。
- 修复优化结果解析：模型截断 JSON 时，若已完整返回 `optimized`（以及可选的 anchor/default）字段，则保留已返回内容并提示可能不完整，而不是把原始 JSON 当提示词显示。
- 原 9 个技能、73 张提示词卡、`language` 配置与内容快照（98 个内容文件）不变。公开仓库根目录原创内容未被修改。

### v0.1.2（2027-01-02）

- 首次把公开根 `07c883e`（含 Muse `8defc3f`）的快照打进插件并发布，更新 6 个 `SKILL.md`。
- 引入私人工程正本 + Actions 一键同步流程；`dsh-plugin/` 为公开镜像。

### v0.1.1 与 v0.1.0

- 初始 DSH 插件（10 个技能）与工程迁移；详见私人仓库根 `更新说明书.md` 或公开仓库 `dsh-plugin/说明书.md` 的交接记录。

## [CONTRIBUTING] 参与贡献

请先阅读 [`CONTRIBUTING.md`](CONTRIBUTING.md)。重点：一个 PR 只解决一个主要问题；写清平台、范围、验证结果；PR 标题必须通俗易懂，**AI 生成的标题必须先改写成人话**；不要手改公开根原创内容或公开 `dsh-plugin/`；不要复制其他插件的代码、图片或文案。

## [LICENSE] 许可证

插件代码与新增文档采用 MIT 许可证，版权署名 Voyageur·A Jie（见 [`LICENSE`](LICENSE)）。原创技能与提示词卡内容的版权归 Voyageur·A Jie，随仓库以 MIT 发布；技能中提到的参考库保留各自许可。

---

<p align="center"><sub>Voyageur Skills · Voyageur.AJie · DeepSeek Harness Plugin</sub></p>
