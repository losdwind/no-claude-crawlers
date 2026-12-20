# no-claude-crawlers

[English](README.md) | [简体中文](README.zh-CN.md)

Copy-paste `robots.txt` rules, framework configs, WAF/server hard-block snippets, official IP-range generation, and a zero-dependency CLI verifier to opt out of Anthropic/Claude crawlers.

Interactive copy-paste page: **https://losdwind.github.io/no-claude-crawlers/**

## Anthropic / Claude user agents

Anthropic splits its web crawling into three active tokens. Two legacy tokens are also included as defensive fallbacks.

| User-Agent | Purpose | Status |
| --- | --- | --- |
| `ClaudeBot` | AI model training data collection | Active |
| `Claude-SearchBot` | Search indexing for Claude web search | Active |
| `Claude-User` | On-demand fetch triggered by a Claude user prompt | Active |
| `anthropic-ai` | Legacy Anthropic crawler token | Deprecated |
| `Claude-Web` | Legacy Claude web fetcher token | Deprecated |

Machine-readable catalog: [`bots.json`](bots.json) · Official IP feed: [`https://claude.com/crawling/bots.json`](https://claude.com/crawling/bots.json)

## Choose a mode

| Mode | Blocks | Allows | Best for |
| --- | --- | --- | --- |
| **Strict** (`presets/strict/`) | `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `anthropic-ai`, `Claude-Web` | Other crawlers (`*`) | Full opt-out from training, search indexing, and live user fetches |
| **Training-only** (`presets/training-only/`) | `ClaudeBot`, `anthropic-ai`, `Claude-Web` | `Claude-SearchBot`, `Claude-User`, other crawlers (`*`) | Opting out of model training while keeping search and user-directed visibility |

## Quick copy-paste (`robots.txt`)

### Strict mode (block all)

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

### Training-only mode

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

> Append the rules above to your existing `robots.txt`. If creating a new file, add `User-agent: *` and `Allow: /` above them so other crawlers stay allowed.

## Presets by stack

| Stack | Strict | Training-only |
| --- | --- | --- |
| `robots.txt` | [`presets/strict/robots.txt`](presets/strict/robots.txt) | [`presets/training-only/robots.txt`](presets/training-only/robots.txt) |
| Next.js App Router (`robots.ts`) | [`presets/strict/nextjs-robots.ts`](presets/strict/nextjs-robots.ts) | [`presets/training-only/nextjs-robots.ts`](presets/training-only/nextjs-robots.ts) |
| Cloudflare WAF | [`presets/strict/cloudflare-waf.txt`](presets/strict/cloudflare-waf.txt) | [`presets/training-only/cloudflare-waf.txt`](presets/training-only/cloudflare-waf.txt) |
| Nginx | [`presets/strict/nginx.conf`](presets/strict/nginx.conf) | [`presets/training-only/nginx.conf`](presets/training-only/nginx.conf) |
| Caddy | [`presets/strict/caddy.Caddyfile`](presets/strict/caddy.Caddyfile) | — |
| Apache (`.htaccess`) | [`presets/strict/apache.htaccess`](presets/strict/apache.htaccess) | — |

## `robots.txt` vs hard enforcement

`robots.txt` is voluntary. Anthropic states that its official crawlers honor `robots.txt` directives, including separate groups per user agent. It does **not** stop third-party scrapers that spoof User-Agent headers.

For hard enforcement (`403`), block by User-Agent at your edge/server **and/or** filter against Anthropic's published IP ranges.

Generate current IP rules directly from Anthropic's feed:

```bash
# Plain CIDRs (one per line)
node scripts/fetch-ip-rules.mjs

# Cloudflare WAF expression
node scripts/fetch-ip-rules.mjs --format cloudflare

# Nginx deny directives
node scripts/fetch-ip-rules.mjs --format nginx

# Caddy matcher
node scripts/fetch-ip-rules.mjs --format caddy
```

## Verify a site

Check any domain's `robots.txt` with the zero-dependency Node.js CLI:

```bash
node scripts/check-site.mjs example.com
node scripts/check-site.mjs example.com --json
node scripts/check-site.mjs example.com --require strict
node scripts/check-site.mjs example.com --require training-only
```

Verdicts: `STRICT_BLOCKED`, `TRAINING_ONLY_BLOCKED`, `PARTIAL`, or `ALLOWED`.

With `--require`, the script exits `0` when satisfied and `1` otherwise, so it can run directly in CI.

Run parser unit tests:

```bash
node scripts/check-site.mjs --self-test
```

## Badge & adopters

Optional README badge:

```md
[![Claude crawlers: blocked](https://img.shields.io/badge/Claude%20crawlers-blocked-1D1D1F)](https://github.com/losdwind/no-claude-crawlers)
```

To list your site, open a PR updating [`ADOPTERS.md`](ADOPTERS.md).

## License

[MIT](LICENSE)
