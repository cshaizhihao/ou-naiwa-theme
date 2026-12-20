# 来源与第三方许可

本仓库的自有代码和维护者提供的 AI 生成素材按 [MIT](LICENSE) 开源。第三方代码、字体及额外下载的点缀按下表保留各自来源与许可。

| 内容 | 来源 | 许可与说明 |
| --- | --- | --- |
| 主题起步模板、Theme SDK 类型与随附开发文档 | [DStatus CLI](https://www.npmjs.com/package/dstatus)、[官方文档](https://docs.dstatus.sh/theme-sdk-quickstart) | 主题在官方 React 模板上开发，保留 SDK 接入规范。CLI npm 包声明 ISC；SDK 与主控权利归原作者。 |
| React / React DOM | Meta Platforms, Inc. and affiliates | MIT，见 [许可全文](public/licenses/React-MIT.txt) |
| Lucide 图标 | Lucide Contributors；部分图标源自 Cole Bemis 的 Feather | ISC / MIT，见 [许可全文](public/licenses/Lucide-ISC-MIT.txt) |
| Nunito Variable | The Nunito Project Authors | SIL OFL 1.1，见 [许可全文](public/licenses/Nunito-OFL.txt) |
| ZCOOL KuaiLe | The ZCOOL KuaiLe Project Authors | SIL OFL 1.1，见 [许可全文](public/licenses/ZCOOL-KuaiLe-OFL.txt) |
| 8 个 `naiwa-s*.webp` 页面边缘点缀 | 由 naiwa.meme 的对应 PNG 派生；原作者 Ti，原项目 TarelX/Milk-Frog | **MIT，可修改和再分发，包括通过 DStatus 官方市场随主题分发。** 见 [逐文件来源与 SHA-256](public/stickers/NAIWA-LICENSE.txt) 和 [原作者 MIT 全文](public/licenses/Naiwa-Accents-MIT.txt)。 |
| 叶问主角、大笑 GIF、爬行 GIF、卡片表情、开屏视频、笑声音效、展示板与顶部精灵图 | 维护者 cshaizhihao（OU-deCat / 欧德凯特）使用 AI 制作并提供，包含其后期加工与转码文件 | **MIT，允许 DStatus 官方插件市场连同主题向所有站长打包分发；允许接收者依 MIT 条款使用、修改与再分发。** 见 [逐文件生成来源声明](public/licenses/AI-ASSETS.md) 和 [MIT 全文](public/licenses/PROJECT-LICENSE.txt)。 |

## 分发许可

本主题随包素材均已在上表给出来源和分发条款。维护者明确允许 DStatus 官方插件市场构建、打包、托管并向站长分发本主题及随包素材。维护者提供的 AI 生成素材依项目 MIT 许可开放；8 个第三方边缘点缀保留原作者 Ti 的 MIT 版权与许可声明；字体与依赖遵循各自许可。

素材许可只涵盖许可方可授予的权利，不转让第三方既有角色、商标等权利。

## 运行时数据

DStatus 主控与探针程序不是本项目的一部分。本仓库不附带生产节点数据、Cloudflare 账号配置、D1 数据、访客记录、SSH 密钥或 API Token。

1.11.2 起欢迎板提供 IP.SB 查询：面板和网络查询开启时，浏览器直接向 `https://api.ip.sb/geoip` 请求当前访客的公网 IP、地区、ASN 与网络组织。IP.SB 能看到连接 IP、浏览器跨域 `Origin` 及常规请求元数据；请求不携带 Cookie、Referrer、节点数据或管理员凭据。主题不计数、不持久保存结果；可在设置中关闭查询。IP.SB 是外部服务，服务条件与数据处理由其提供方决定，不属于本项目 MIT 授权内容。
