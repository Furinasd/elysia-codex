# Elysia Codex

给 Mac 上的 ChatGPT 和 Codex 做的两套角色主题。用爱莉希雅的「始源花海」时，可以挪动人物，把正文留在最舒服的位置；读到一半去忙别的，回来还能翻到刚才那条回复。流萤的「萤火花庭」把微光留给首页，打开任务，画面就静下来。

**[下载 4.0.1 · Apple 芯片 Mac](https://github.com/Furinasd/elysia-codex/releases/download/v4.0.1/elysia-codex-4.0.1-macOS-arm64.zip)**　·　[版本说明与校验值](https://github.com/Furinasd/elysia-codex/releases/tag/v4.0.1)

## 读到哪，就从哪继续

![示例对话里的阅读书签：记住安装说明，滚到源码构建一段，再点「回到书签」，原来的回复重新出现](docs/screenshots/reading-bookmark.webp)

点开任务页右上角的缎带，选「记住当前位置」。往后翻了几屏，再点「回到书签」，那条回复会回到原来的阅读位置。每个对话单独记。上面的动图用 4.0.1 的书签组件和任务页样式录制，文字来自示例对话。

## 始源花海 · 调人物，也调阅读纸

![工坊浅色预览，人物位置为 0%，回复落在暖白阅读纸上](docs/screenshots/workshop-portrait-light.webp)

![工坊深色预览，人物位置为 100%，爱莉希雅向右移，正文仍在左侧](docs/screenshots/workshop-portrait-dark.webp)

两张图都来自 4.0.1 工坊的原生预览。对照同一句回复，文字始终在左侧，深色图里的爱莉向右移了一段。拖动「任务页人物位置」就能这样调整构图，浅色和深色共用你选好的位置。

阅读纸只衬在消息下面，两侧仍看得到花海。白天是暖白，夜里换成墨蓝灰。遇到大段代码，还可以加深阅读底色，或直接切到「实色阅读纸」。

### 翻看始源花海的设计手稿

![V3 首页设计稿：人物在右侧，问候语和工作入口在左侧](docs/screenshots/v3-home-concept.png)

![V3 交互设计手稿，展示始源花海的六处细节](docs/screenshots/v3-details.png)

这两张图记录了 V3 的设计构想。如今首页的菱形可以翻问候笺，任务页则把缎带留给了阅读书签。

## 萤火花庭 · 只有萤火在动

![取自发行版首页视频的十秒循环：流萤和月亮保持静止，画面左侧的金色光点缓缓明灭](docs/screenshots/firefly-home.webp)

这段循环取自发行版随附的首页视频。可以盯着远处的月亮看一会儿：构图始终安稳，光只在左侧花丛里起落。进入对话后，客户端会换用静态封面。

| 打开首页 | 进入任务 | 对话变长 |
| --- | --- | --- |
| 播放花庭微光；开启「减少动态效果」时显示静态封面。 | 收起视频，保留人物插画，让正文和代码占据阅读区。 | 自动减少装饰动效；切回短页面后，按当前偏好恢复。 |

[查看萤火花庭的配色、终端插画与动态设计](docs/流萤主题开发与切换回归记录.md)

## 第一次使用

下载版适用于 Apple 芯片 Mac，最低系统版本为 macOS 14。请先安装官方 ChatGPT / Codex 桌面客户端。

1. 解压下载包，把「小小GPT美化工坊」和「美化版 Codex」两个 App 一起移到同一个文件夹，保留原名。
2. 打开「小小GPT美化工坊」，选好主题，点击「应用主题」。如果 Codex 已经打开，先保存手头的工作，再按提示重启。
3. 下次直接打开「美化版 Codex」即可沿用上次的选择。想回到原来的界面，在工坊里点击「暂停主题」。

下载包使用项目的自签名证书，未经 Apple 公证。首次打开时，macOS 可能提示无法验证开发者。[Apple 的首次打开说明](https://support.apple.com/zh-cn/102445)

### 美化启动时，谁在申请权限？

4.0.2 源码版通过签名校验后，让官方客户端独立承担自己的文件访问等权限。工坊仍通过私有管道加载主题。直接启动和美化启动可以共用官方客户端已有的系统授权。若之前只给工坊授权，首次使用相应功能时，macOS 可能询问官方客户端的权限。

4.0.1 下载版由工坊承担部分子进程的权限，弹窗上可能显示工坊。4.0.2 使用 macOS 的非公开进程接口，系统缺少该接口时会提示直接打开官方客户端。

从 4.0.1 起，工坊和启动器各自保留稳定的签名身份。同一身份发布的更新可以沿用已有授权。从旧临时签名版升级，或改用另一张证书自行构建时，系统可能重新询问。如果同时使用上游工坊，两者会共用应用标识和本地偏好。

### 从源码构建

安装 Xcode Command Line Tools 后运行：

```bash
git clone https://github.com/Furinasd/elysia-codex.git
cd elysia-codex
./setup-signing.sh
./build-app.sh
```

应用会安装到 `~/Applications`。`setup-signing.sh` 只需在每台构建用的 Mac 上运行一次，请保留登录钥匙串中的签名身份。已有代码签名证书的维护者可以通过 `ELYSIA_SIGNING_IDENTITY` 指定证书的完整 SHA-1 指纹。首次构建会从上游固定版本下载素材并校验 SHA-256；只想生成应用包时，运行 `./build-app.sh --build-only`，产物在 `Build/`。

主题样式以 `Engine/assets/theme.css` 为准，交付前同步到 `Engine/assets/dream-skin.css`。开发与验收细节见[主题开发手册](docs/主题开发避雷手册.md)和[项目状态](PROJECT_STATUS.md)。

## 来源与使用许可

Elysia Codex 在 Rubiadragon 的「小小GPT美化工坊」基础上继续开发。这个版本围绕长对话重新设计了阅读底色、人物构图和书签，并为 macOS 更新保留稳定的签名身份。[上游项目](https://github.com/Rubiadragon/xiaoxiao-gpt-theme-studio)

这是免费的非商业同人项目。项目自有代码与文档采用 PolyForm Noncommercial 1.0.0，禁止售卖或付费捆绑。爱莉希雅、流萤及相关作品的权利归米哈游及相应权利人，Codex、ChatGPT 和 GPT 等商标归 OpenAI。项目由社区独立维护，未经上述公司的官方认可。第三方素材的权利与软件许可分别列明。[软件许可](LICENSE) · [素材清单](ASSET_MANIFEST.md) · [第三方权利声明](THIRD_PARTY_NOTICES.md)
