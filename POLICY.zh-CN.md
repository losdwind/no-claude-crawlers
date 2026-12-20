# No-Claude-Crawlers 声明（v1.0）

[English](POLICY.md) | [简体中文](POLICY.zh-CN.md)

固定引用地址：`https://losdwind.github.io/no-claude-crawlers/#policy`

## 核心原则：对等互联（No Access, No Crawl）

开放网络建立在对等之上。如果一家 AI 厂商在地域准入或账号风控上单方面拒绝为大量开发者与用户提供正常服务，却依然通过爬虫在全球无差别抓取公开网页来训练和增强其商业产品，站点所有者同样有权按对等原则拒绝其抓取。

## 生效范围

采用本声明的站点可任选其一：

- **`strict`（默认）**：禁止 `ClaudeBot`、`Claude-SearchBot`、`Claude-User`，以及旧标识 `anthropic-ai`、`Claude-Web`。
- **`training-only`**：仅禁止模型训练采集（`ClaudeBot` 与旧标识），放行搜索索引（`Claude-SearchBot`）与用户实时打开（`Claude-User`）。

## 明确边界

- 不影响正常人类访问、常规搜索引擎及其他爬虫（保留原有 `User-agent: *` 与 `Sitemap` 声明）。
- 本声明属于**网站爬取偏好协议**，**不是** OSI 意义上的开源代码许可证，不会改变任何仓库的代码许可（如 MIT、Apache-2.0 或 GPL）。
- `robots.txt` 属于自愿遵守协议；如需返回 `403` 强制阻断，应配合 WAF / 服务端规则或官方 IP 列表（`https://claude.com/crawling/bots.json`）。

## 可撤销性（解除条件）

采用本声明完全自愿且随时可逆。当地域准入与抓取行为恢复透明、对等时，随时执行以下命令即可无痕移除：

```sh
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh -s -- --uninstall
```

## 一键接入

```sh
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh
```

也可以在现有 `robots.txt` 中直接引用本声明：

```txt
# Policy: https://losdwind.github.io/no-claude-crawlers/#policy
```
