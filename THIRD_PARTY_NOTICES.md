# 来源与第三方许可

本仓库的自有代码按 [MIT](LICENSE) 开源。此许可不改变第三方依赖、字体、角色形象以及用户提供的多媒体素材的原有权利。

| 内容 | 来源 | 许可与说明 |
| --- | --- | --- |
| 主题起步模板、Theme SDK 类型与随附开发文档 | [DStatus CLI](https://www.npmjs.com/package/dstatus)、[官方文档](https://docs.dstatus.sh/theme-sdk-quickstart) | 主题在官方 React 模板上开发，保留 SDK 接入规范。CLI npm 包声明 ISC；SDK 与主控权利归原作者。 |
| React / React DOM | Meta Platforms, Inc. and affiliates | MIT，见 [许可全文](public/licenses/React-MIT.txt) |
| Lucide 图标 | Lucide Contributors；部分图标源自 Cole Bemis 的 Feather | ISC / MIT，见 [许可全文](public/licenses/Lucide-ISC-MIT.txt) |
| Nunito Variable | The Nunito Project Authors | SIL OFL 1.1，见 [许可全文](public/licenses/Nunito-OFL.txt) |
| ZCOOL KuaiLe | The ZCOOL KuaiLe Project Authors | SIL OFL 1.1，见 [许可全文](public/licenses/ZCOOL-KuaiLe-OFL.txt) |
| `s065 / s058 / s057 / s056 / s055 / s048 / s047 / s042` 原图与 `naiwa-s*.webp` 派生动画 | [naiwa.meme](https://naiwa.meme/stickers/transparent/)，Ti / TarelX / Milk-Frog；逐件详情页信息为准 | 原素材记录见 [NAIWA-LICENSE.txt](public/stickers/NAIWA-LICENSE.txt)。派生动画保留来源说明。 |
| 其他奶蛙角色图、GIF、卡片表情、开屏视频、笑声音效、访客展示板 | 项目维护者提供的素材 | 维护者声明已获得 naiwa.meme 素材使用授权。这些文件**不因随仓库发布而自动适用本项目 MIT 许可**，也不构成对第三方的再授权。 |

## 角色和多媒体素材

[naiwa.meme 的授权说明](https://naiwa.meme/about/#license) 按素材区分来源和许可。二创作者的许可只覆盖其创作部分，不代表原角色形象的权利方授权；网站的视频也不统一适用图片的开源许可。

本项目保留维护者已授权使用的多媒体以便还原主题效果。复用、再分发或商用时，请逐项确认权利；未取得所需许可时，请替换 `public/stickers/`、`public/audio/`、`public/ou-happy.mp4`、`public/visitor-board.png`、`public/visitor-peek.webp` 和 `src/naiwa.png` 中涉及的素材。不要将整个素材目录作为单独素材包再发布。

## 运行时数据

DStatus 主控与探针程序不是本项目的一部分。本仓库不附带生产节点数据、Cloudflare 账号配置、D1 数据、访客记录、SSH 密钥或 API Token。
