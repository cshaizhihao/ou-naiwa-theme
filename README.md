<div align="center">

# OU · 奶蛙值班室

**一套有点恶搞，也认真展示数据的 DStatus 明暗动态主题。**

![Version](https://img.shields.io/github/v/release/cshaizhihao/ou-naiwa-theme?color=6bc8a0)
![Theme SDK](https://img.shields.io/badge/DStatus_Theme_SDK-1-4dafa4)
![Code License](https://img.shields.io/badge/Code_License-MIT-c6a363)
![TypeScript](https://img.shields.io/badge/TypeScript-React_19-3178c6)

[在线演示](https://tz.zze.cc/) · [备用演示](https://jbxx.de/) · [下载安装包](https://github.com/cshaizhihao/ou-naiwa-theme/releases/latest) · [反馈问题](https://github.com/cshaizhihao/ou-naiwa-theme/issues)

</div>

墨绿暗底、青绿曲线、暖金粒子，加上一群不太严肃的奶蛙。首页默认使用竖版节点卡片；详情页保留清晰的数据层次、交互图表与原版能力入口。主题用于个人探针展示，监控数据、权限和实时连接由 DStatus 主控与 Theme SDK 提供。

![桌面端首页](docs/screenshots/desktop.webp)

> 预览图使用官方离线沙箱模拟节点，不包含生产节点或访客记录。本项目为独立第三方主题；市场上架状态以官方审核结果为准。

## 看看效果

| 浅色首页 | 浅色详情 |
| --- | --- |
| ![浅色首页](docs/screenshots/desktop-light.webp) | ![浅色详情](docs/screenshots/detail-light.webp) |

| 手机首页 | 节点详情 |
| --- | --- |
| ![手机端首页](docs/screenshots/mobile.webp) | ![暗色节点详情](docs/screenshots/detail.webp) |

## 功能

- **明暗展示台**：深色使用墨绿与暖金，浅色使用淡绿与奶白；支持浅色 / 深色 / 跟随系统，初始偏好遵循主控。
- **竖版节点卡片**：CPU、内存等资源分成两行，展示硬件规格、实时上下行、流量配额、到期信息；支持卡片 / 列表、分组与筛选。
- **三网线路**：电信、联通、移动的延迟、24 小时状态格与回程标签；是否显示取决于主控数据及站点设置。
- **会动的奶蛙**：叶问主角点击后大笑五秒并播放笑声；流量进度条爬行动画；离线与无限流量节点使用专属表情；可选开场视频、分层粒子与页面边缘点缀。开屏默认关闭，启用后默认静音。
- **细节交互**：卡片按压反馈、首页与详情名称过渡、返回恢复滚动位置和筛选状态、实时数值占位防抖。
- **易读详情**：适配明暗模式的资源和网络图表、放大查看、系列显隐、曲线聚焦、手机触摸读数；支持 SDK 提供的当前 TCP 连接数等指标。
- **页面覆盖**：首页、节点详情、网络质量、服务状态，保留主控下发的导航、字段开关、品牌信息和权限限制。
- **访客欢迎板**：自动展示当前访客的公网 IP、地区国旗、ASN、网络组织与浏览器，数据来自 IP.SB；无需密钥或自建服务。保留收起展开动画，可关闭查询或整个面板，不进行访问计数。
- **动效节制选项**：支持系统“减少动态效果”、后台页面暂停粒子，并提供轻量模式。

开屏只在站长启用后播放，默认静音，提供开启声音与跳过入口。主角音效在用户点击后播放，角色恢复时停止。

## 安装到 DStatus

推荐 **DStatus `2.26.12.011` 正式版或更新版本**，完整支持 Theme SDK 1 / 主题清单 schema 2。测试通道自 `2.26.12.009.dev-70` 起已支持，因此清单保留 `>=2.26.12.009` 兼容声明。`2.26.12.008` 使用旧主题接口，不支持本包。

1. 在 [Releases](https://github.com/cshaizhihao/ou-naiwa-theme/releases/latest) 下载 **`ou-naiwa-1.11.2.zip`**。
2. 打开 DStatus 后台 **插件 → 已安装 → 主题**，上传此 zip。
3. 按需打开主题“设置”，然后点击“预览”。
4. 确认效果后点击“启用”。

**请选择 Release 附件中的主题安装包。** GitHub 自动生成的 `Source code (zip)` 是源码归档，不能直接作为主题上传。

更新前保留原主题安装包。同 ID `ou-naiwa` 会替换已安装版本，若该主题已启用，更新会直接面向访客生效。需要分开试用时，请先修改 `manifest.json` 的 ID 再打包。

需要回到官方界面时，可在后台停用主题、结束私人预览，或临时在地址后添加 `?ds_theme=off`。主控原有的数据与配置仍由主控管理。

## 主题设置

这些选项通过 DStatus 后台主题“设置”下发，均为公开外观参数。

| 选项 | 默认值 | 作用 |
| --- | --- | --- |
| `accentColor` | `#16765a` | 主题强调色 |
| `density` | `comfortable` | 卡片和列表的间距，可选 `compact` |
| `layoutWidth` | `adaptive` | 画布宽度，可选 `focused` / `full` |
| `showIspRoutes` | `true` | 三网模式中的回程线路标签 |
| `showSparklines` | `true` | 默认展开网络趋势与历史图表 |
| `lightweight` | `false` | 关闭模糊和部分装饰动效 |
| `showIntro` | `false` | 开启每会话一次的静音开屏，可主动开启声音 |
| `showWelcomeBoard` | `true` | 显示本站欢迎板；关闭后不进行 IP 查询 |
| `showVisitorNetwork` | `true` | 欢迎板内自动查询 IP.SB，关闭后仅显示站名和浏览器 |

节点是否公开、哪些字段可以显示、详情页签和导航顺序，继续使用主控的站点设置。主题不会将管理员私有指标开放给访客。

SDK 尚未提供的 TCP 连接历史、负载历史、磁盘读写历史及管理员诊断能力，可通过详情页的原版入口查看，具体权限由主控校验。主题不会用浏览器临时采样代替服务器历史。

### IP 信息与隐私

欢迎板开启且 `showVisitorNetwork` 为 `true` 时，浏览器直接向 **`https://api.ip.sb/geoip`** 发起一次 HTTPS 查询。无需填写密钥，也不请求主题维护者的服务器。主题不进行访问次数、独立访客或历史记录统计，不把查询结果写入任何浏览器持久存储或站点数据库。

请求使用 `credentials: "omit"`、`referrerPolicy: "no-referrer"`，不发送 Cookie、页面路径、节点信息或管理员凭据。IP.SB 作为查询服务方能看到访客的连接 IP，以及浏览器跨域请求自带的 `Origin` 站点来源和常规网络请求元数据；其日志与数据处理遵循 [IP.SB 服务说明](https://ip.sb/)。主题内也提供 IP.SB 来源链接。

单次查询 5 秒超时，同一页面文档内切换路由或收起展开不重复请求。遇到断网、服务限流、CORS / CSP 拦截、格式错误等情况，网络字段显示“暂不可用”，不阻塞主题首屏。结果表示 IP 出口的归属地，使用代理时可能与实际所在地不同。ASN 对应的网络组织也未必是用户的宽带品牌。

站长可关闭 `showVisitorNetwork` 停止后续查询，或关闭 `showWelcomeBoard` 隐藏整个面板。已有 `showWelcomeBoard: false` 的站点升级后继续保持关闭。若主控 CSP 限制外联，需在官方支持的白名单中允许 `connect-src https://api.ip.sb`，无需放开任意域名。IP.SB 的可用性、配额和使用条件以其官方说明为准。

## 本地开发

需要 **Node.js 20+**，推荐 Node.js 24，以及 npm、Git。字体和展示素材随项目提供，无需配置外部字体 CDN。

```bash
git clone https://github.com/cshaizhihao/ou-naiwa-theme.git
cd ou-naiwa-theme
npm ci
npm run dev
```

打开终端给出的本地地址。开发工具会探测 `http://127.0.0.1:5555` 的 DStatus 主控，未连接时自动使用离线沙箱，包含 11 台边界模拟节点和空分组；无需部署主控即可修改 UI。

如需连接自己的主控调试：

```bash
DSTATUS_TARGET=https://status.example.com npm run dev
```

仅连接自己拥有或获准使用的主控。开发模式的“DS 开发”浮层用于切换数据源、设置和异常预览，不会包含在生产安装包中。

### 检查和打包

```bash
# 类型检查与生产构建
npm run build

# 首次运行前，若没有可用 Chrome / Chromium
npx playwright-core install chromium

# 官方静态检查与真实浏览器验收
npm run check:browser

# 再次构建、检查并生成主题安装包
npm run pack
```

产物位于 `out/ou-naiwa-1.11.2.zip`。`out/`、`dist/` 和本地配置不会提交到源码仓库。GitHub Actions 会执行构建、浏览器验收及打包，并保留构建附件。

### 目录

```text
src/                    React 页面、组件、Theme SDK 类型与样式
public/                 展示素材、字体和逐项许可记录
docs/                   随模板提供的 SDK 文档、开发规范和沙箱截图
manifest.json           主题 ID、版本、页面能力与兼容范围
settings.schema.json    后台可配置的公开外观参数
AGENTS.md               面向开发者及 AI 编程工具的接入规范
```

## 素材来源与市场修订

主题代码采用 [MIT License](LICENSE)。第三方依赖与素材单独保留原许可，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

- 8 个 `naiwa-s*.webp` 页面边缘点缀由 naiwa.meme 对应 PNG 制成。原 PNG 与 Ti 的上游文件经过 SHA-256 比对，逐项来源及版权记录见 [NAIWA-LICENSE.txt](public/stickers/NAIWA-LICENSE.txt)。它们按 MIT 许可允许修改、打包及通过 DStatus 官方市场分发，附 [原作者完整许可](public/licenses/Naiwa-Accents-MIT.txt)。
- 维护者提供的叶问主角、大笑动图、开屏视频、音效和展示板由维护者使用 AI 制作，随本主题按 MIT 开源，**明确允许 DStatus 官方市场连同主题打包分发**。见 [AI 素材逐文件声明](public/licenses/AI-ASSETS.md)。这批素材不归属于上述第三方桌宠项目。
- 欢迎板不附带私站计数后端；1.11.2 起提供明确披露、可关闭的 IP.SB 查询，不进行访问统计。主控监控数据仍完全由 SDK 提供。此项外部查询的市场可用性以对应版本的官方审核结论为准。

感谢 [DStatus](https://docs.dstatus.sh/theme-sdk-quickstart)、[naiwa.meme](https://naiwa.meme/) 的素材整理与各原作者；各方署名只对应已核实的具体内容。

## 官方市场投稿

官方现已支持在 [投稿页面](https://market.dstatus.sh/submit) 填入公开仓库地址，自动拉取源码并构建、体检和审核。也可按照 [最新官方投稿文档](https://github.com/fev125/dstatus-theme-sdk/blob/main/docs/%E6%8A%95%E7%A8%BF.md) 使用 CLI 或 HTTP API。

源码公开与 Release 发布不代表已通过市场审核。请以官方返回的投稿状态为准；在上架前，可使用本仓库 Release 安装包手动安装。

## 反馈与更新

[更新记录](CHANGELOG.md) · [提交问题](https://github.com/cshaizhihao/ou-naiwa-theme/issues)

反馈时请附 DStatus 版本、主题版本、浏览器、屏幕尺寸、复现步骤和脱敏截图。请勿提交 SSH 密钥、API Token、Cookie、访客 IP 或私有节点数据。
