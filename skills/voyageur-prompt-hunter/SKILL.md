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
5. **入库**：优化后的版本经 jie 确认存入万象视觉库提示词分类，作为 jie 的原创提示词；原料来源仅在内部记录中保留一行出处（许可证要求），不随提示词对外展示。

## 规则
- 优化版必须真正重写：换措辞、换题材细节、按 jie 风格重组，不逐字复制原文。
- 他人角色、品牌、IP 不带入；只借技法和结构。
- GPL-3.0 来源（awesome-image-video-prompts）只借结构技法重写，不整段复制分发。
- 批量优化时一张一张/一条一条给 jie 确认，确认后才入库。
