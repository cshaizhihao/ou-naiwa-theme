<div align="center">

# OU · 奶蛙值班室

**一套有点恶搞，也认真展示数据的 DStatus 暗色动态主题。**

![Version](https://img.shields.io/github/v/release/cshaizhihao/ou-naiwa-theme?color=6bc8a0)
![Theme SDK](https://img.shields.io/badge/DStatus_Theme_SDK-1-4dafa4)
![Code License](https://img.shields.io/badge/Code_License-MIT-c6a363)
![TypeScript](https://img.shields.io/badge/TypeScript-React_19-3178c6)

[在线演示](https://tz.zze.cc/) · [备用演示](https://jbxx.de/) · [下载安装包](https://github.com/cshaizhihao/ou-naiwa-theme/releases/latest) · [反馈问题](https://github.com/cshaizhihao/ou-naiwa-theme/issues)

</div>

墨绿暗底、青绿曲线、暖金粒子，加上一群不太严肃的奶蛙。首页默认使用竖版节点卡片；详情页保留清晰的数据层次、交互图表与原版能力入口。主题用于个人探针展示，监控数据、权限和实时连接由 DStatus 主控与 Theme SDK 提供。

![桌面端首页](docs/screenshots/desktop.webp)

> 预览图使用官方离线沙箱的模拟节点，不包含正式站的私有节点和访客记录。本项目为独立第三方主题，尚未提交官方主题市场。

## 看看效果

| 手机首页 | 节点详情 |
| --- | --- |
| ![手机端首页](docs/screenshots/mobile.webp) | ![暗色节点详情](docs/screenshots/detail.webp) |

## 功能

- **暗色展示台**：墨绿与暖金配色、玻璃质感面板、居中页脚；桌面和手机分别适配。当前版本固定使用暗色外观。
- **竖版节点卡片**：CPU、内存等资源分成两行，展示硬件规格、实时上下行、流量配额、到期信息；支持卡片 / 列表、分组与筛选。
- **三网线路**：电信、联通、移动的延迟、24 小时状态格与回程标签；是否显示取决于主控数据及站点设置。
- **会动的奶蛙**：叶问主角点击后大笑五秒并播放笑声；流量进度条爬行动画；离线与无限流量节点使用专属表情；全屏开场视频、分层粒子与页面边缘点缀。
- **细节交互**：卡片按压反馈、首页与详情名称过渡、返回恢复滚动位置和筛选状态、实时数值占位防抖。
- **易读详情**：暗色资源和网络图表、放大查看、系列显隐、曲线聚焦、手机触摸读数；支持 SDK 提供的当前 TCP 连接数等指标。
- **页面覆盖**：首页、节点详情、网络质量、服务状态，保留主控下发的导航、字段开关、品牌信息和权限限制。
- **可选访客展示板**：可收起的奶蛙展示板，支持 IP、地区国旗、ASN / 运营商、浏览器和累计访问序号。需另行配置同源 Worker + D1，详见下文。
- **动效节制选项**：支持系统“减少动态效果”、后台页面暂停粒子，并提供轻量模式。

浏览器可能限制带声音自动播放；开屏提供开启声音及跳过入口。主角音效在用户点击后播放，角色恢复时停止。

## 安装到 DStatus

推荐 **DStatus `2.26.12.011` 正式版或更新版本**，完整支持 Theme SDK 1 / 主题清单 schema 2。测试通道自 `2.26.12.009.dev-70` 起已支持，因此清单保留 `>=2.26.12.009` 兼容声明。`2.26.12.008` 使用旧主题接口，不支持本包。

1. 在 [Releases](https://github.com/cshaizhihao/ou-naiwa-theme/releases/latest) 下载 **`ou-naiwa-1.11.0.zip`**。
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

节点是否公开、哪些字段可以显示、详情页签和导航顺序，继续使用主控的站点设置。主题不会将管理员私有指标开放给访客。

SDK 尚未提供的 TCP 连接历史、负载历史、磁盘读写历史及管理员诊断能力，可通过详情页的原版入口查看，具体权限由主控校验。主题不会用浏览器临时采样代替服务器历史。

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

产物位于 `out/ou-naiwa-1.11.0.zip`。`out/`、`dist/` 和本地配置不会提交到源码仓库。GitHub Actions 会执行构建、浏览器验收及打包，并保留构建附件。

### 目录

```text
src/                    React 页面、组件、Theme SDK 类型与样式
public/                 动画、音频、视频、展示板和字体相关许可
docs/                   随模板提供的 SDK 文档、开发规范和沙箱截图
visitor/                可选 Cloudflare Worker + D1 后端与部署说明
manifest.json           主题 ID、版本、页面能力与兼容范围
settings.schema.json    后台可配置的公开外观参数
AGENTS.md               面向开发者及 AI 编程工具的接入规范
```

## 可选访客信息与计数

**上传主题安装包不会自动部署统计后端。** 仓库附带的实现原用于 `tz.zze.cc` 与 `jbxx.de`，仅请求同源 `/_ou/visit`；安装到其他站点时不会向这两个演示站发送数据。

在自己的站点使用，需要修改前端允许域名、Worker 允许域名与基线 SQL，并配置 Cloudflare Worker、D1 数据库和同域路由。完整步骤见 [visitor/README.md](visitor/README.md)。未配置时，展示板只显示可获取的信息，其余显示“暂不可用”。

计数数据库保存匿名事件键、域名、时间和历史基线，不保存 IP、地区、ASN 或浏览器；这些网络信息仅在当前响应中用于展示。计数代表页面访问次数，刷新会增加，不是独立访客人数，也不是防刷系统。Cloudflare 平台日志与主控访问日志由站长自行管理。

## 许可与素材

本项目的自有代码采用 [MIT License](LICENSE)。第三方代码、字体和多媒体的来源与权利边界见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

**奶蛙角色、GIF、开屏视频、音效及访客展示板不因随仓库发布而统一适用 MIT，也不构成对所有使用者的素材再授权。** 维护者使用了自行提供和已获授权的素材；复用、再分发或商用时，请逐项确认许可或替换为自己的素材。不要将整个素材目录作为素材包单独分发。

感谢 [DStatus](https://docs.dstatus.sh/theme-sdk-quickstart) 提供 Theme SDK、React 起步模板和开发工具，感谢 [naiwa.meme](https://naiwa.meme/) 的创作者与素材整理者。

## 官方市场投稿

官方现已支持在 [投稿页面](https://market.dstatus.sh/submit) 填入公开仓库地址，自动拉取源码并构建、体检和审核。也可按照 [最新官方投稿文档](https://github.com/fev125/dstatus-theme-sdk/blob/main/docs/%E6%8A%95%E7%A8%BF.md) 使用 CLI 或 HTTP API。

源码公开与 Release 发布不代表已通过市场审核。请以官方返回的投稿状态为准；在上架前，可使用本仓库 Release 安装包手动安装。

## 反馈与更新

[更新记录](CHANGELOG.md) · [提交问题](https://github.com/cshaizhihao/ou-naiwa-theme/issues)

反馈时请附 DStatus 版本、主题版本、浏览器、屏幕尺寸、复现步骤和脱敏截图。请勿提交 SSH 密钥、API Token、Cookie、访客 IP 或私有节点数据。
