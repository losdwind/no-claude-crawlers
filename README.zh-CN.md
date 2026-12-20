# no-claude-crawlers

[English](README.md) | [简体中文](README.zh-CN.md)

开箱即用的 `robots.txt` 规则、框架配置、WAF / 服务端硬拦截片段、官方 IP 段生成脚本与零依赖命令行检测工具，用于按需禁止 Anthropic / Claude 爬虫抓取你的网站。

在线复制页：**https://losdwind.github.io/no-claude-crawlers/**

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

## 徽章与登记列表

可选 README 徽章：

```md
[![Claude crawlers: blocked](https://img.shields.io/badge/Claude%20crawlers-blocked-1D1D1F)](https://github.com/losdwind/no-claude-crawlers)
```

如需登记站点，欢迎提交 PR 修改 [`ADOPTERS.md`](ADOPTERS.md)。

## 协议

[MIT](LICENSE)
