# Elysia Codex

给 Mac 上的 Codex 和 ChatGPT 换上爱莉希雅或流萤的主题。在「始源花海」里，首页藏着一封爱莉写给你的信。进入对话，点顶栏的书本就能收起插画、暂停自动声音，专心读代码。

**[下载 5.0.1 · Apple 芯片 Mac](https://github.com/Furinasd/elysia-codex/releases/download/v5.0.1/elysia-codex-5.0.1-macOS-arm64.zip)**　·　[发行说明与 SHA-256](https://github.com/Furinasd/elysia-codex/releases/tag/v5.0.1)

![始源花海的来信画稿，酒红顶栏呼应信封上的蜡印](docs/screenshots/5.0.1-wine.png)

## 始源花海 · 从一封信开始

点首页左下角的封蜡拆信，或点右下角的放大按钮看完整画稿。

点顶栏的「始源花海」，可以把默认的「回眸」换成上图的「来信」。白天有象牙酒红和瓷白玫瑰两种纸色。选「跟随客户端」后，切到深色外观就能看到同一幅画的夜稿。

| 瓷白玫瑰 · 回眸 | 月下蔷薇 · 回眸 |
| --- | --- |
| ![瓷白底色与浅玫瑰色顶栏](docs/screenshots/5.0.1-blush.png) | ![深色背景下的回眸夜稿](docs/screenshots/5.0.1-night.png) |

以上是 5.0.1 的客户端实机截图，项目和模型名称已替换为示例文字。

**读长对话**　点「阅读书签」里的「记住当前位置」。翻到后面想对照前文，再点「回到书签」。每个对话单独记，窗口变窄时画稿会淡下来，给正文留出宽度。

**听一句问候**　在桌面工坊打开「声音与问候」，点「从米哈游获取中文原声」，试听后点「应用主题」。自动语音默认关闭。问候和完成时的声音可以分别开关，也可以只听语气词。录音保存在本机，三枚水晶提示音随应用提供。

**换成流萤**　在桌面工坊选择「萤火花庭」。首页的萤火缓缓明灭，进入对话就换成静态插画。

## 第一次使用

需要 Apple 芯片、macOS 14 或更高版本，以及已安装的官方 ChatGPT / Codex 桌面客户端。

1. 解压下载包，把「小小GPT美化工坊」和「美化版 Codex」放在同一文件夹，保留原名。
2. 打开「小小GPT美化工坊」，预览并选好主题，点「应用主题」。如果客户端已打开，先保存工作，再确认重启。
3. 以后从「美化版 Codex」启动就能沿用设置。想恢复原界面，在桌面工坊点「暂停美化」。

只想暂停一个窗口时，在「始源花海」里关闭「主题美化」，点小花即可恢复。

### 签名与权限

下载包使用项目自签名证书，未经 Apple 公证。首次运行时，macOS 可能提示无法验证开发者。[查看 Apple 的首次打开说明](https://support.apple.com/zh-cn/102445)

工坊校验官方客户端签名后，通过本机私有管道加载主题，保留官方应用文件和签名。文件访问由官方客户端申请。如果过去只给工坊授权，系统可能再次询问。美化启动依赖 macOS 非公开进程接口，系统不支持时可直接打开官方客户端。

## 从源码构建

安装 Xcode Command Line Tools 后，在终端运行以下命令。

```bash
git clone https://github.com/Furinasd/elysia-codex.git
cd elysia-codex
./setup-signing.sh
./build-app.sh
```

每台 Mac 只需运行一次 `setup-signing.sh`。请保留钥匙串里的签名身份，换证书可能触发重新授权。也可以用 `ELYSIA_SIGNING_IDENTITY` 指定已有证书的完整 SHA-1 指纹。

首次构建会从上游固定版本获取素材并校验 SHA-256。默认安装到 `~/Applications`。若只想生成应用包，运行 `./build-app.sh --build-only`，产物在 `Build/`。

[主题开发手册](docs/主题开发避雷手册.md) · [项目状态与实测记录](PROJECT_STATUS.md)

## 致谢与许可

Elysia Codex 基于 Rubiadragon 的[小小GPT美化工坊](https://github.com/Rubiadragon/xiaoxiao-gpt-theme-studio)继续开发。两者共用应用标识和本地偏好。

这是免费的非官方同人项目。项目自有代码和文档采用 PolyForm Noncommercial 1.0.0，禁止售卖和付费捆绑。角色、配音、字体与商标的权利归各自权利人所有。

[软件许可](LICENSE) · [素材清单](ASSET_MANIFEST.md) · [第三方权利声明](THIRD_PARTY_NOTICES.md)
