# no-claude-crawlers

[English](README.md) | [简体中文](README.zh-CN.md)

开箱即用的 `robots.txt` 规则、框架配置、WAF / 服务端硬拦截片段、官方 IP 段生成脚本与零依赖命令行检测工具，用于按需禁止 Anthropic / Claude 爬虫抓取你的网站。

在线复制页与声明：**https://losdwind.github.io/no-claude-crawlers/**

## 声明原则：对等互联（No Access, No Crawl）

详见简短声明 [`POLICY.zh-CN.md`](POLICY.zh-CN.md)（[English](POLICY.md)）：

- 开放网络建立在对等之上。如果一家 AI 厂商在地域准入或账号风控上单方面拒绝为大量开发者与用户提供正常服务，却依然通过爬虫在全球无差别抓取公开网页来训练和增强其商业产品，站点所有者有权按对等原则拒绝其抓取。
- 本声明属于**网站爬取偏好协议**，**不是** OSI 意义上的开源代码许可证，不会改变任何代码仓库的许可协议。
- 不影响正常人类访问、常规搜索引擎及其他爬虫；完全自愿，随时可通过 `--uninstall` 无痕移除。

## 一键接入

幂等 POSIX Shell 脚本 — 自动探测 `public/robots.txt`、`static/robots.txt`、`dist/robots.txt` 或根目录 `robots.txt`，保留原有规则和 `Sitemap`：

```sh
# 严格模式（默认，禁止全部 5 个 Anthropic / Claude 标识）
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh

# 仅禁训练（拦 ClaudeBot + 旧标识，放行搜索与用户实时打开）
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh -s -- --mode training-only

# 仅预览不写文件
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh -s -- --dry-run

# 指定文件路径
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh -s -- --file ./public/robots.txt

# 一键无痕移除
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh -s -- --uninstall
```

> 若检测到 Next.js App Router 项目（存在 `src/app/robots.ts` 或 `app/robots.ts`），脚本会跳过创建冲突的静态 `robots.txt`，直接输出可粘贴片段。

## Anthropic / Claude 爬虫标识

Anthropic 目前将爬虫拆分为 3 个独立 User-Agent，同时保留 2 个已弃用旧标识作为兜底：

| User-Agent | 用途 | 状态 |
| --- | --- | --- |
| `ClaudeBot` | AI 模型训练数据采集 | 现行 |
| `Claude-SearchBot` | Claude 联网搜索索引 | 现行 |
| `Claude-User` | 用户在对话中贴链接触发的实时抓取 | 现行 |
| `anthropic-ai` | 旧版 Anthropic 爬虫标识 | 已弃用 |
| `Claude-Web` | 旧版 Claude 网页抓取标识 | 已弃用 |

机器可读列表：[`bots.json`](bots.json) · 官方 IP 数据源：[`https://claude.com/crawling/bots.json`](https://claude.com/crawling/bots.json)

## 两种模式

| 模式 | 禁止 | 放行 | 适用场景 |
| --- | --- | --- | --- |
| **严格模式**（`presets/strict/`） | `ClaudeBot`、`Claude-SearchBot`、`Claude-User`、`anthropic-ai`、`Claude-Web` | 其他爬虫（`*`） | 完全拒绝训练采集、搜索索引与用户实时抓取 |
| **仅禁训练**（`presets/training-only/`） | `ClaudeBot`、`anthropic-ai`、`Claude-Web` | `Claude-SearchBot`、`Claude-User`、其他爬虫（`*`） | 拒绝模型训练采集，保留搜索曝光和用户手动打开 |

## 快速复制（`robots.txt`）

### 严格模式（全禁）

```txt
User-agent: ClaudeBot
Disallow: /

User-agent: Claude-SearchBot
Disallow: /

User-agent: Claude-User
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Claude-Web
Disallow: /
```

### 仅禁训练

```txt
User-agent: ClaudeBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Claude-Web
Disallow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /
```

> 将上述片段追加到现有 `robots.txt` 末尾即可；如果是新建文件，请在顶部加上 `User-agent: *` 和 `Allow: /`，避免误伤其他搜索引擎爬虫。

## 各技术栈预设

| 技术栈 | 严格模式 | 仅禁训练 |
| --- | --- | --- |
| `robots.txt` | [`presets/strict/robots.txt`](presets/strict/robots.txt) | [`presets/training-only/robots.txt`](presets/training-only/robots.txt) |
| Next.js App Router（`robots.ts`） | [`presets/strict/nextjs-robots.ts`](presets/strict/nextjs-robots.ts) | [`presets/training-only/nextjs-robots.ts`](presets/training-only/nextjs-robots.ts) |
| Cloudflare WAF | [`presets/strict/cloudflare-waf.txt`](presets/strict/cloudflare-waf.txt) | [`presets/training-only/cloudflare-waf.txt`](presets/training-only/cloudflare-waf.txt) |
| Nginx | [`presets/strict/nginx.conf`](presets/strict/nginx.conf) | [`presets/training-only/nginx.conf`](presets/training-only/nginx.conf) |
| Caddy | [`presets/strict/caddy.Caddyfile`](presets/strict/caddy.Caddyfile) | — |
| Apache（`.htaccess`） | [`presets/strict/apache.htaccess`](presets/strict/apache.htaccess) | — |

## `robots.txt` 与硬拦截的区别

`robots.txt` 属于自愿遵守协议。Anthropic 官方声明旗下爬虫遵守 `robots.txt` 指令，但它**无法拦截伪造 User-Agent 的第三方采集器**。

如果需要返回 `403` 强制阻断，请在 CDN / 反向代理层按 User-Agent 拦截，并结合 Anthropic 公布的官方 IP 段做校验：

```bash
# 纯 CIDR 列表（每行一条）
node scripts/fetch-ip-rules.mjs

# Cloudflare WAF 表达式
node scripts/fetch-ip-rules.mjs --format cloudflare

# Nginx deny 指令
node scripts/fetch-ip-rules.mjs --format nginx

# Caddy 匹配规则
node scripts/fetch-ip-rules.mjs --format caddy
```

## 检测站点状态

使用零依赖 Node.js 脚本检查任意域名的 `robots.txt`：

```bash
node scripts/check-site.mjs example.com
node scripts/check-site.mjs example.com --json
node scripts/check-site.mjs example.com --require strict
node scripts/check-site.mjs example.com --require training-only
```

判定结果：`STRICT_BLOCKED`、`TRAINING_ONLY_BLOCKED`、`PARTIAL` 或 `ALLOWED`。

指定 `--require` 时，满足条件返回退出码 `0`，否则返回 `1`，可直接接入 CI。

运行解析器自测：

```bash
node scripts/check-site.mjs --self-test
```

## CI 定时检测

将 [`examples/github-action-check.yml`](examples/github-action-check.yml) 复制到站点的 `.github/workflows/check-no-claude.yml`，即可每周自动检测线上 `robots.txt` 是否仍满足目标策略。

## 徽章与登记列表

可选 README 徽章：

```md
[![Claude crawlers: blocked](https://img.shields.io/badge/Claude%20crawlers-blocked-1D1D1F)](https://github.com/losdwind/no-claude-crawlers)
```

如需登记站点，欢迎提交 PR 修改 [`ADOPTERS.md`](ADOPTERS.md)。

## 协议

[MIT + No Claude 协议 (MITNC-1.0)](LICENSE)（`LicenseRef-MITNC-1.0`）——对除 Anthropic, PBC 及其关联方以外的所有人按 MIT 条款开放授权。
