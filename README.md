# 小小GPT美化工坊

一个面向 macOS Codex / ChatGPT 桌面客户端的非官方本地主题工坊。当前公开版内置“始源花海（爱莉希雅）”与“萤火花庭（流萤）”两套精选主题，并保留动态首页、静态任务页、系统指针（始源花海）、长对话性能模式、后台/空闲省电、Shell 与文件预览适配等能力。

> 当前源码版本：**4.0.1（build 58）**。“始源花海”使用静态爱莉希雅主视觉；“萤火花庭”在首页播放人物锁定的流萤微光视频，在任务、插件、设置和长对话中自动改用静态封面。升级只迁移项目已知的旧默认图，不覆盖用户导入素材。

> 本项目免费、源码公开且仅授权非商业使用；不得售卖、付费分发、捆绑收费或用于其他商业用途。由于许可证限制商业使用，它不是 OSI 定义下的“开源软件”。
>
> “GPT”是 OpenAI 的商标。该名称由项目维护者指定，本项目未获 OpenAI 授权或认可；公开发行仍存在品牌合规风险，并会配合合理的更名要求。

本项目基于 [Rubiadragon 的小小GPT美化工坊](https://github.com/Rubiadragon/xiaoxiao-gpt-theme-studio)。

## 始源花海 4.0

浅色阅读纸偏暖白，深色采用墨蓝灰。回复左缘的一道细线标识作者，用户消息沿用右对齐与淡玫瑰底色。侧栏长标题静止时显示省略号，悬停可查看全文。选中聊天时先亮起细线，再显出底色。打开阅读书签时，菜单从按钮下方轻移入位。系统或客户端启用减少动态效果、工坊启用静止动效，以及长对话省电时，这些装饰动效会关闭。

萤火花庭在减少动态效果时暂停首页视频并显示静态封面。关闭该选项后，前台首页恢复播放。

### V3 设计档案

![始源花海 V3 整窗设计稿](docs/screenshots/v3-home-concept.png)

![花海里的六个小细节 · V3 设计预览](docs/screenshots/v3-details.png)

图中展示的是设计构图。工坊保留客户端原有的会话、审批、侧栏收展与滚动交互。主题为顶栏和导航铺设静态色带，阅读纸只衬住当前内容。工坊可切换深浅预览、调整人物位置与阅读底色，或选择实色阅读纸和静止动效。

3.0.2 的任务摘要由内容层绘制圆角。阅读书签使用缎带图标，菜单向窗口内展开。

点首页的菱形可以翻问候笺。任务页的「阅读书签」可保存和恢复当前阅读位置。工坊的十三枚星印独立保存在本机，回信在应用主题成功后出现。关闭「角色彩蛋」并应用即可收起这些入口；长任务自动收起装饰动效。

## 上游主题画面参考

### 主题工坊

![小小GPT美化工坊](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/theme-workshop.jpeg)

### 始源花海 · Chat 首页

![Chat 首页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/chat-home.png)

### 始源花海 · Work 首页

![Work 首页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/work-home.png)

### 始源花海 · Codex 首页

![Codex 首页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/codex-home.png)

### 萤火花庭 · Chat 首页

![流萤 Chat 首页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/firefly-chat-home.png)

### 萤火花庭 · Work 首页

![流萤 Work 首页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/firefly-work-home.png)

### 萤火花庭 · Codex 首页

![流萤 Codex 首页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/firefly-codex-home.png)

### 长对话与任务页

![长对话任务页](https://raw.githubusercontent.com/Rubiadragon/xiaoxiao-gpt-theme-studio/a4ace7836ae9a5d3ad23a73724f509ad5eb68695/docs/screenshots/codex-task-long.png)

## 安全边界

- 不修改 `/Applications/ChatGPT.app`、官方资源或官方签名。
- 官方客户端与工坊通过启动时继承的匿名管道通信。旧版通过回环端口启动的实例需要正常退出一次。
- 校验官方 App 签名与其自带运行时；异常时安全失败。
- 暂停主题后移除注入样式、观察器、事件与资源 URL。管道随本次客户端退出而关闭。
- 此机制面向受信任的 macOS 账户和原样构建的工坊。安装包或账户已被控制时需要从可信来源重建。
- 同一用户安装此项目和原工坊时，两者共用工坊标识与 ~/Library/Application Support/QingyuThemeStudio 下的偏好。

## 系统要求

- macOS 14 或更新版本
- 已安装官方 ChatGPT / Codex macOS 客户端
- Xcode Command Line Tools（用于从源码构建）

## 安装

Apple 芯片 Mac 可直接下载编译好的工坊。解压后把两个 App 一起移到同一个文件夹，打开「小小GPT美化工坊」，选择主题并点击「应用主题」。以后可用旁边的「美化版 Codex」启动。[下载 4.0.1（macOS 14+，Apple 芯片）](https://github.com/Furinasd/elysia-codex/releases/download/v4.0.1/elysia-codex-4.0.1-macOS-arm64.zip)

下载版使用项目的自签名证书，未经 Apple 公证。首次打开时 macOS 可能提示无法验证开发者。可在发布页核对压缩包的 SHA-256，并参考 [Apple 的首次打开说明](https://support.apple.com/zh-cn/102445)。

### 从源码构建

```bash
git clone https://github.com/Furinasd/elysia-codex.git
cd elysia-codex
./setup-signing.sh  # 每台构建用 Mac 首次执行一次
./build-app.sh
open "$HOME/Applications/小小GPT美化工坊.app"
```

首次从干净检出构建时，脚本从上游固定提交取得素材并逐个核对 SHA-256。之后可离线构建。

工坊安装在 `~/Applications/小小GPT美化工坊.app`。工坊和启动器各自保留原来的应用标识，并复用登录钥匙串里的同一张代码签名证书。以后更新直接执行 `./build-app.sh` 即可，更新过程会保留已有桌面快捷方式。首次从旧版临时签名迁移时，macOS 可能会对用到的每项权限再问一次；随后的同身份更新可以沿用选择。

`setup-signing.sh` 为这台 Mac 创建专用自签证书，私钥导入钥匙串后不可导出。首次签署构建时，钥匙串可能请你确认系统 `codesign` 使用这把钥匙。请保留原钥匙串。换机或重建证书会改变签名身份。已有发布证书的维护者可跳过初始化，通过环境变量 `ELYSIA_SIGNING_IDENTITY` 指定钥匙串中代码签名证书的完整 SHA-1 指纹。已有稳定签名的安装只有通过原身份校验才会被替换。

构建脚本同时生成「美化版 Codex.app」启动入口。使用 `./build-app.sh --build-only` 可以只构建，将 `Build` 中的两个 App 放在同一文件夹即可使用。

## 使用

1. 打开“小小GPT美化工坊”。
2. 选择“始源花海”或“萤火花庭”，点击“应用主题”。首次切换为管道连接时按提示正常重启客户端。
3. 使用“始源花海”时，拖动预览下方的“任务页人物位置”。向右拖，爱莉就向右移。工坊即时预览构图，已应用主题的任务页同步更新。
4. 调整会自动保存，浅色与深色共用。消息列使用客户端原有的宽度，人物可被消息自然遮挡。
5. 想恢复官方外观时点击“暂停主题”。

应用过一次主题后，打开 `~/Applications/美化版 Codex.app` 即可用上次应用的主题启动 Codex。可把这个入口拖到 Dock。若 Codex 已用官方图标打开，确认重启即可应用主题。

官方客户端更新后，先完全退出官方客户端，再从“小小GPT美化工坊”重新应用。不要修改或重新签名官方 App。

## 公开版与私人开发版的区别

- 使用从当前稳定源码导出的单次干净历史，不携带私人仓库提交记录。
- 文档已去除本机路径、任务编号、邮箱和开发会话记录。
- 仓库保存素材来源、固定版本与摘要。构建本地应用时从上游取得登记的素材。
- 不附带含第三方品牌标志的自定义 Pets 精灵包；保留对官方 Pets 界面的隔离式主题适配。
- 应用图标使用原创水晶花徽记，不把 OpenAI 标志并入项目品牌。
- 用户仍可在本地导入其有权使用的图片或 MP4；这些本地素材不会自动进入仓库。

## 开发与验证

主题样式的权威源是 `Engine/assets/theme.css`，交付前必须与 `Engine/assets/dream-skin.css` 字节一致。

```bash
./prepare-art.sh
.agents/skills/build-codex-theme/scripts/validate-theme.sh
.agents/skills/build-codex-theme/scripts/validate-theme.sh --build
```

完整开发约束与真实页面验收矩阵见 [AGENTS.md](AGENTS.md) 和 [主题开发避雷手册](docs/主题开发避雷手册.md)。

## 许可证与禁止售卖

项目自有的软件源码按 [PolyForm Noncommercial License 1.0.0](LICENSE) 授权：允许个人研究、学习、修改和非商业分发，不授权商业使用。禁止售卖本项目、收费提供本项目、付费捆绑、以本项目吸引付费订阅或用作商业服务的一部分。

角色、游戏、平台名称及第三方素材不由软件许可证重新授权，详见 [公开版素材清单](ASSET_MANIFEST.md) 与 [第三方声明](THIRD_PARTY_NOTICES.md)。

## 米哈游角色主题声明

本主题使用的爱莉希雅与流萤相关视觉仅用于非官方、免费、非商业同人主题展示。爱莉希雅、《崩坏3》、流萤、《崩坏：星穹铁道》及其相关名称、角色设定、世界观和知识产权归米哈游及相应权利人所有。本项目与米哈游、HoYoverse 不存在隶属、赞助、认可或官方合作关系。

项目所有者已确认流萤主题素材可用于当前非商业公开发行，并承担该产品决策；这不是米哈游官方授权，也不构成对角色素材的重新许可。软件代码许可证与第三方角色、商标和视觉素材的权利始终分离。

按 HoYoLAB《Honkai Impact 3rd Fan Work Guide》的权利声明：

> © All rights reserved by miHoYo
>
> Other properties and any right, title, and interest thereof and therein (intellectual property rights included) not derived from Honkai Impact 3rd belong to their respective owners.

该指南有地区与作品范围限制，不能替代对具体素材来源与授权的核验。流萤主题的设计与回归记录见 [流萤主题开发与切换回归记录](docs/流萤主题开发与切换回归记录.md)。若权利人认为仓库中的文件需要移除，请通过 GitHub Issue 联系维护者，我们会优先处理。

## OpenAI 声明

Codex、ChatGPT、GPT、OpenAI 及相关标志是 OpenAI 的商标或财产。本项目仅描述兼容对象，不隶属于 OpenAI，也不代表 OpenAI 的认可、赞助或合作。公开版名称按维护者要求包含“GPT”，但不主张该商标权，也不把 OpenAI 标志并入项目图标；若权利人提出合理要求，将再次更名。
