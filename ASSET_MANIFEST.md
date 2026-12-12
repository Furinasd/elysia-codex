# 公开版素材清单

此清单记录上游项目的素材说明。构建素材按文件名、来源与校验和登记。docs/screenshots 下另有两张设计预览，首页沿用已登记的 elysia-origin-hero.png，彩蛋手稿展示六种交互构想。运行 prepare-art.sh 或构建应用时，从 Rubiadragon/xiaoxiao-gpt-theme-studio 的固定提交 a4ace7836ae9a5d3ad23a73724f509ad5eb68695 获取构建所需素材。软件许可证不会自动覆盖第三方角色、商标或产品界面。

## 始源花海 5.0.1

`elysia-v5.sha256` 校验十个随源码提供的文件。

- `Engine/assets/theme-art/elysia-v5-*.png` 包含回眸和来信各自的日稿、夜稿，以及封蜡。五幅均为本项目的非商业同人视觉。
- `Engine/assets/elysia-v5/` 包含三枚水晶提示音、Pinyon Script 字体和随附的 SIL OFL 1.1 许可。

中文配音由使用者选择获取。工坊从[圣芙蕾雅档案馆](https://baike.mihoyo.com/bh3/wiki/content/1784/detail)对应的米哈游服务器取得两段录音，按 [VoicePack.swift](Sources/VoicePack.swift) 中的 SHA-256 校验后，在本机生成问候、完成、短问候和轻笑四段。仓库与发行包均不含这些录音。若来源不可用，可以继续使用主题、提示音或自行导入音频。

## 上游登记素材

| 路径 | 用途 | 公开版处理 |
| --- | --- | --- |
| `Engine/assets/theme-art/elysia-origin-hero.png` | 主题主视觉 | 项目开发过程中生成/加工的爱莉希雅非商业同人视觉；保留米哈游权利声明 |
| `Engine/assets/theme-art/elysia-chibi-actions-v1.png` | 交互状态与 Q 版动作 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/theme-art/elysia-codex-capabilities-v1.png` | Codex 能力卡片 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/theme-art/elysia-work-*-v2.png` | Work 语义卡片 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/theme-art/elysia-cursor-sprite-v2.png` | 互动光标状态 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/theme-art/elysia-shell-pixel-v1.png`、`v2.png` | Shell 夜间花园背景 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/theme-art/qingyu-theme-studio-app-icon-v1.png` | 公开版 App 图标 | Q 版爱莉希雅同人图；抱枕徽记为本项目水晶花设计，不含 OpenAI 标志 |
| `Engine/assets/theme-art/firefly-maid-garden-hero-v1.png` | 流萤静态主视觉与任务页封面 | 项目生成/加工的非商业同人素材；项目所有者确认可用于当前非商业公开发行 |
| `Engine/assets/theme-art/firefly-maid-garden-home-v2.mp4` | 流萤首页动态层 | 项目生成/加工的微光循环；单 I 帧、人物区域锁定；当前默认 |
| `Engine/assets/theme-art/firefly-maid-garden-home-v1.mp4` | 流萤首页旧版回归素材 | 仅用于问题复现与回退，不作为默认；项目所有者确认可随当前非商业源码发行 |
| `Engine/assets/theme-art/firefly-maid-shell-v1.png`、`v2.png` | 流萤 Shell 背景 | 项目生成/加工的 Q 版非商业同人素材；v2 为当前默认 |
| `Engine/assets/theme-art/firefly-maid-work-*-v1.png` | 流萤 Work 语义卡片 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/theme-art/firefly-maid-codex-v1.png` | 流萤 Codex 能力卡片 | 项目生成/加工的非商业同人素材 |
| `Engine/assets/default-background.png` | 默认占位背景 | 抽象花园背景，不作为第三方官方素材包发布 |
| 上游固定版 `docs/screenshots/*.png` | 真实界面演示 | 上游项目的演示截图，仅链接上游固定版本 |

以上“项目生成/加工”描述素材在本项目中的制作来源，不主张拥有爱莉希雅、流萤的角色设定、游戏世界观或米哈游相关知识产权。项目所有者对流萤素材的当前发行确认不等于米哈游官方授权，也不产生可转授权的第三方角色权利。

## 不随公开版分发

- 未在上表登记、或未经项目所有者确认可用于当前非商业公开发行的动态壁纸与角色素材。
- 从其他站点、游戏包或官方客户端提取的素材包。
- 含 OpenAI 标志并会被误认为联合品牌的 App 图标或自定义 Pets 精灵。
- 私人仓库中的临时素材、生成中间件、原始提示记录和本机缓存。
- 用户通过文件选择器在本地导入的图片、视频与主题文件。

## 权利与下架

完整第三方权利声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。如文件来源或公开分发范围受到合理质疑，应先从发行包中移除，再核验来源，不以版权声明代替授权。
