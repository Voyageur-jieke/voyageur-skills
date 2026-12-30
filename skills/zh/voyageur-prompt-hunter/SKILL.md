---
name: voyageur-prompt-hunter
description: Take reference prompts from jie's local libraries, extract their structure and technique, then rewrite and optimize them into jie's own Voyageur prompt library in jie's style and specs. Use when jie wants prompt inspiration, a prompt for a subject, or to convert reference prompts into their own.
---

# Voyageur 提示词猎手（优化入库版）
Author: Voyageur·A Jie.

## 定位
参考提示词只是原料。目标是把别人的提示词**拆解、优化、重写**成 jie 自己的 Voyageur 提示词，存入 jie 的提示词库，成为 jie 的资产。不是收藏别人的原文。

## 优化流水线
1. **检索原料**：按题材查本地参考库（ai-image-prompts / gpt-image-style-library / awesome-image-video-prompts）和 Voyageur 画风库（五维拆解、双编号）。
2. **拆骨架**：提取结构与技法——构图、光影、材质、镜头、氛围词、负面词——不保留原文措辞和他人角色/IP。
3. **重写优化**：
   - 用 jie 的题材与风格重写（东方幻想/国风仙侠、写实水墨、半写实3D国漫CG等，按 jie 指定）
   - 补齐 jie 的规格：无文字水印（除非指定）、物理合理、完整不裁切、画风定位明确
   - 强化有效词、删冗余词、修逻辑矛盾（如光效与核心混淆）
   - 中英双版：中文说明版 + 英文生成版
4. **标注归类**：题材 / 器型或主体 / 画风 / 主色 / 版式 / 适用场景，给 Voyageur 编号。
5. **入库**：优化后的版本经 jie 确认存入你的视觉库提示词分类，作为 jie 的原创提示词；原料来源仅在内部记录中保留一行出处（许可证要求），不随提示词对外展示。

## 规则
- 优化版必须真正重写：换措辞、换题材细节、按 jie 风格重组，不逐字复制原文。
- 他人角色、品牌、IP 不带入；只借技法和结构。
- GPL-3.0 来源（awesome-image-video-prompts）只借结构技法重写，不整段复制分发。
- 批量优化时一张一张/一条一条给 jie 确认，确认后才入库。
- 优化版信息量不得低于原版：分段写【主体】【对手/陪体】【环境】【光影】【规格】，细节到姿态、衣料状态、表情、粒子；必带负面提示词（中英双版），针对性防错（多武器、护手变形、手指、现代元素等）。
- 风格化3D黏土配方：stylized 3D clay render + smooth sculpted + matte；fingerprint/photograph 会变实物，ultra detailed 会变精致手办，两者都避开（2026-12-31 三版验证）。
- 全品类保留（2026-12-31 jie）：不只国风，真人自拍/产品/社媒等都需要的，只剔除敏感类（未成年、裸露色情、换脸明星）。提示词只做参考结构，具体样式按 jie 当时方向重新设计。
- 敏感标准（jie 2026-12-31 澄清）：敏感=涉政类（政治人物/选举/宣传等），这类剔除；其余全品类保留作参考，样式按方向重设。
- 选举海报模板也剔除（jie 2026-12-31 确认有问题），涉政52条全剔不放宽。

- 卡片格式：英文整块在前（提示词+负面同一代码块），中文整块在后（提示词+负面同一代码块），不英中交错，用户一键复制。
- 每张卡分精简版和详细版，双语都有：英文整块（精简代码块、详细代码块），中文整块（精简版、详细版）。精简版要素齐全不啰嗦，详细版分【主体】【环境】【光影】【规格】。
