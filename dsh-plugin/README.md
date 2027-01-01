# Voyageur Skills · Voyageur.AJie

Original creative skills by Voyageur.AJie, built from my own design sheets and workflow.

Skills are split by language: `skills/en/` English, `skills/zh/` Chinese. Download only the folder you need.
Skill 按语言分文件夹：`skills/en/` 英文，`skills/zh/` 中文，按需下载。

本仓库的 `dsh-plugin/` 子目录是一个 DeepSeek Harness（DSH）插件包 `dsh-voyageur-skills`：安装后在技能目录里注册 9 个 Voyageur 技能，并额外生成一个 `voyageur-prompt-library` 技能用来检索仓库自带的 73 张双语提示词卡。全部内容随插件离线提供，插件运行时不联网，也不会修改你的其他配置。插件内置内容来自仓库根目录 `skills/`、`prompts/`、`references/` 的快照（`dsh-plugin/content/`），仓库其他内容不受影响。

> 改动插件本身（而非技能内容）之前，先读 `dsh-plugin/说明书.md`。

## 安装（DeepSeek Harness / DSH）

在 DSH 的 **插件市场** 搜索 Voyageur Skills 安装（收录后）；或在 **插件 / Plugins** 页面点击 **添加插件 / Add plugin**，选择本仓库的 `dsh-plugin` 子目录，或使用 GitHub 子目录地址 `https://github.com/Voyageur-jieke/voyageur-skills/tree/main/dsh-plugin`。插件会立即激活，并在之后的对话里出现在技能目录中。

- 插件标识：`dsh-voyageur-skills`
- 配置行 id：`voyageur-skills`
- 适配版本：DSH `^0.4.0-rc.2`
- 目录：本仓库 `dsh-plugin/`

## 包含的技能 / Included skills

| Skill | Purpose / 用途 |
|---|---|
| `original-visual-creation` | Original visual creation: characters / scenes / weapons / illustration / video（原创视觉创作总纲） |
| `voyageur-character-sheet` | Character design sheets: three-view / expressions / costume / master prompt（角色设定表） |
| `voyageur-scene-sheet` | Scene sheets: 9-camera grid / layout / lighting（场景多机位设定表） |
| `voyageur-weapon-poster` | Weapon posters, multi-view sheets, artifact compendium（武器海报与图鉴） |
| `voyageur-prompt-workshop` | Prompt library: build and optimize your own prompt collection（提示词工坊） |
| `voyageur-video-director` | Video storyboard, multi-part chaining（视频导演） |
| `voyageur-card-forge` | Game card systems and animation（游戏角色卡与卡牌系统） |
| `voyageur-style-atlas` | Art style atlas: five-dimension breakdown, dual codes（画风图鉴） |
| `voyageur-dev-spec` | Dev spec manual system: read-first manual, volumes by work type, rollback, cross-AI handoff（开发规范） |
| `voyageur-prompt-library`（插件生成） | 73 张双语提示词卡库的目录与定位（V-PROMPT-001 至 073，按用途分 9 类） |

## Prompts / 提示词库

`prompts/` — bilingual prompt cards (English + Chinese in one file), categorized by English folder names.
双语提示词卡（中英同文件），英文文件夹分类。

提示词卡库路径：`prompts/<分类>/V-PROMPT-xxx.md`（插件安装后对应 `dsh-plugin/content/prompts/...`）。每张卡内含英文精简版/详细版、中文精简版/详细版代码块和针对性负面提示词；`voyageur-prompt-library` 技能里列出了每张卡的编号、标题、分类和绝对路径，可直接读取对应卡片。

Install for other agents: copy a skill folder (`skills/zh/<skill>` or `skills/en/<skill>`) into your agent's skills directory.

## 配置（DSH 插件）

配置项只有一个：

| 配置 | 默认值 | 说明 |
|---|---|---|
| `language` | `zh` | 加载 `zh`（中文）或 `en`（英文）版本的 9 个技能；提示词卡库本身中英双语，不受影响。 |

插件默认的 `cordis.patch.yml` 已写入 `language: zh`。切换语言：在 DSH 的插件配置里把 `language` 改为 `en`，然后关闭再开启本插件（或重启 DSH）使新语言生效。技能名在两种语言下相同，不会重复注册。

## 更新

**用户**：仓库更新后，在 DSH 的插件管理器 / 插件市场里更新本插件并重新启用（或重启 DSH）即可加载新内容。手工使用时直接重新复制技能目录即可。

**维护者**：原创技能/提示词/参考库内容由 Voyageur 用 Muse 在公开仓库（`Voyageur-jieke/voyageur-skills`）根目录的 `skills/`、`prompts/`、`references/` 维护，那里是创作正本；插件私有正本仓库里的 `skill-source/` 只是公开根的下游打包镜像，不是原创内容编辑入口。插件更新时，先把公开仓库最新 `main` 的上述根内容（连同 `README.md`、`LICENSE`）完整刷新到私人正本的 `skill-source/`，再在 `dsh-plugin/` 里运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sync-content.ps1
node scripts/smoke-test.mjs
```

`sync-content.ps1` 会自动识别与 `dsh-plugin/` 同级的 `skill-source/`；没有这个目录时（公开仓库布局）使用上级仓库根目录。脚本只写入 `dsh-plugin/content/` 和 `dsh-plugin/snapshot.json`，不会触碰仓库根目录的其他内容，也不会删除 `dsh-plugin/` 里的插件代码。不要手改 `dsh-plugin/content/`；公开镜像里的 `dsh-plugin/` 由私人正本仓库的 Actions 同步，不要直接手改。完整流程、版本号与文档更新要求见随包附带的 `说明书.md`（根 `说明书.md` 自动注入）第 ③ 节与第 ⑦ 节交接区。

## 自行测试

`dsh-plugin/` 提供离线冒烟测试（只读取插件内容并模拟注册，不修改 DSH）：

```powershell
cd dsh-plugin
node scripts\smoke-test.mjs
# 预期输出：OK: zh and en each register 10 skills; prompt library lists 73 cards in 9 categories.
# 本机没有独立 Node 时，可用 DSH 自带的 Electron/Node 运行时
```

## 说明与限制

- 仓库的 `references/` 目录只有一份说明 README，不含实际参考视频；技能正文里提到的 `workspace/your_files/references/...`、本地 `ai-image-prompts` 等参考库属于仓库之外的个人资料，本插件不包含，也无需它们即可加载技能。
- 中文版技能正文中存在原文的措辞（例如描述里的“用户的”），插件保持原样未改写。
- 提示词卡内容为原作者 Voyageur·A Jie 的原创内容，仓库以 MIT 许可发布；参考素材仅作学习参考，版权归原作者所有。插件未改动任何技能或提示词卡正文。
- 插件只注册技能，不添加新的聊天界面按钮或命令；技能会在合适的话题下自动被模型选用，也可以直接点名技能。

## License

MIT — Copyright (c) 2026 Voyageur·A Jie. Reference libraries credited in each skill retain their own licenses.
