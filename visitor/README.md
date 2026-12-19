# 可选访客信息与计数后端

主题的节点和监控数据完全由 DStatus Theme SDK 提供。这个独立的 Cloudflare Worker 只为左下角访客展示板提供 IP、地区、ASN / 运营商和累计访问序号。

**安装主题 zip 不会自动创建 Worker 或数据库。** 未配置时，主题仍可使用，展示板显示浏览器和“暂不可用”。当前源码按维护者原站点设置了 `tz.zze.cc` 与 `jbxx.de` 两个域名；不请求维护者的远端统计服务。

## 自行部署

1. 将 `worker.mjs` 中 `hosts` 改为自己的域名集合，同时修改 `register()` 中要求两个 baseline 域名的 SQL 条件。单域名站可改为 `WHERE EXISTS (SELECT 1 FROM baseline WHERE host = ?)`，并在该语句的 `.bind(key, host)` 后再绑定一次 `host`。
2. 创建 Cloudflare Worker 和 D1 数据库，数据库绑定名称为 `DB`。运行 `schema.sql` 创建空表。
3. 为每个域名插入一条 `baseline`。`visits` 是你自行确认的历史基数，不应凭空填入虚假数据。`from_utc` / `until_utc` 用于记录历史统计范围。
4. 绑定同域路径 `你的域名/_ou/visit*`；建议在同一 Cloudflare 账号中使用橙云代理，确保 `request.cf` 和真实 IP 头由 Cloudflare 填充。
5. 修改 `src/components/VisitorBoard.tsx` 中的 `live` 域名条件以及欢迎语，然后重新打包主题。

示例基线（按自己的域名、实际截止时间和真实历史数替换）：

```sql
INSERT INTO baseline (host, from_utc, until_utc, visits)
VALUES ('status.example.com', '2026-01-01T00:00:00Z', '2026-12-20T00:00:00Z', 0);
```

Cloudflare 登录、数据库 ID、账号 ID 等部署配置保存在你自己的环境里，不要提交到 Git。

## 数据语义

- `GET /_ou/visit` 返回当前访问者的网络信息，不写入访问记录。
- `POST /_ou/visit` 使用每个页面随机生成的 UUID 幂等写入；网络重试使用相同 UUID，避免重复计数。
- 页面在可见时计数；React 重挂载和站内返回不重复计数，刷新新文档会计数。
- 计数数据库只保存匿名事件键、域名、时间和基线；**不保存 IP、地区、ASN、浏览器**。这些字段只在当前响应中显示。
- 序号表示页面访问次数，不是独立人数。多域名共享数据库时合并累加。
- 常见机器人、预取、无头浏览器和预览不计数；不承诺过滤所有自动化访问。

## 部署边界

Worker 限制同源来源并返回 `no-store`。前端传来的 IP 不可信，服务端使用 Cloudflare 注入的数据。请勿把 Worker 的源站放到可伪造这些头的普通反向代理后，且不要将这个轻量计数器当作防刷系统。
