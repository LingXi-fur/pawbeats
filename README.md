<div align="center">

<img src="./public/favicon.svg" width="84" height="84" alt="PawBeats Logo" />

# 🎵 PawBeats · 毛毛节奏乐队

**免费 · 开源 · 纯浏览器 Web Audio 合成的 Furry 萌宠互动编曲音乐盒（五声音阶怎么点都好听！）**

[![Live App](https://img.shields.io/badge/🌐_立即开演蹦迪-lingxi--fur.github.io%2Fpawbeats-f59e0b?style=for-the-badge)](https://lingxi-fur.github.io/pawbeats/)
[![GitHub Release](https://img.shields.io/github/v/release/LingXi-fur/pawbeats?style=for-the-badge&color=059669)](https://github.com/LingXi-fur/pawbeats/releases)
[![Unit Tests](https://img.shields.io/badge/Tests-Vitest-10b981?style=for-the-badge&logo=vitest&logoColor=white)](#%E6%9C%AC%E5%9C%B0%E5%BC%80%E5%8F%91)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb?style=for-the-badge)](./LICENSE)

[简体中文](./README.md) · [English](./README_EN.md) · [💬 神曲晒歌区 Discussions](https://github.com/LingXi-fur/pawbeats/discussions) · [💡 许愿新乐手](https://github.com/LingXi-fur/pawbeats/issues/new/choose)

</div>

---

## v1.2 · [无声排练](https://lingxi-fur.github.io/pawbeats/?practice=1)

- 开排前打开「无声排练」，看四拍指示和当前步数。此模式下播放和点格不会开启声音。切后台即停止，回到页面手动继续。
- 手机每页显示 4 或 8 步，可以直接跳到后半段，按橡皮擦清格子。撤销和重做保留最近 32 次编辑，桌面可用 Ctrl / ⌘ Z 与 Shift Z 组合。
- 「保存工程」下载 .pawbeats.json，换设备后打开，核对标题和 BPM 再替换。关闭标签页前请先保存。工程保留分轨静音，分享链接还会保留无声排练开关，任何拿到链接的人都能读取内容和标题。
- 无声排练影响本地监听。导出 WAV 时以各轨道的静音设置为准。

## ✨ 怎么玩？

- 🐾 **5 只会随节拍蹦迪开口的毛毛乐手**：阿柴鼓手（底鼓/军鼓）、星云狼贝斯、白茶狐主唱、奶糖兔星空铃、青柠龙踩镲拍手！点击舞台上任意一只毛毛即可一键静音/唤醒。
- 🎶 **五声音阶护航 + Tap Tempo 测速**：内置「元气大调五声 / 日系轻快和风 / 梦幻极光 Lo-Fi / 赛博暗夜小调」4 套和谐五声音阶 + 6 首示范曲 + 实时点拍 Tap Tempo 与 **🎲 随机洗脑神曲**！
- 🎹 **键盘实时即兴弹奏**：播放节拍时按键盘 `A S D F G` 就能实时给白茶狐加即兴主旋律 Solo，`Space` 一键播放/暂停。
- 💾 **一键导出真实 44.1kHz 立体声 `.wav` 背景音乐**：基于浏览器 `OfflineAudioContext` 纯前端渲染，使用自己有权分享的素材，下载后可离线保存。
- 🔗 **一键复制神曲分享链接 (`#s=...`)**：把你的 16 步编曲发到 QQ 群或评论区，朋友点开后手动播放。

---

## 🛠️ 本地开发

```bash
git clone https://github.com/LingXi-fur/pawbeats.git
cd pawbeats
npm install
npm run dev
npm test
npm run build
```

🐾 探索全部 11 个免费开源 Furry 本地工具 👉 **[LingXi Furry 开源总站](https://lingxi-fur.github.io/)** · [GitHub 主页](https://github.com/LingXi-fur)
