# No-Claude-Crawlers Policy (v1.0)

[English](POLICY.md) | [简体中文](POLICY.zh-CN.md)

Canonical reference: `https://losdwind.github.io/no-claude-crawlers/#policy`

## Principle — Reciprocity (No Access, No Crawl)

The open web works on reciprocity. When an AI vendor restricts access through broad regional blocks or opaque account bans while continuing to crawl the global open web to train and power its commercial products, site owners have the right to opt out on the same terms.

## Scope

Sites adopting this policy choose one of two modes:

- **`strict` (default)**: Disallows `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, plus legacy tokens `anthropic-ai` and `Claude-Web`.
- **`training-only`**: Disallows model training (`ClaudeBot` and legacy tokens) while allowing `Claude-SearchBot` and `Claude-User`.

## Boundaries

- Does not restrict human visitors, standard search engines, or other crawlers (`User-agent: *` and existing `Sitemap` directives remain intact).
- This is a **web-crawling preference policy**, **not** an OSI-approved software license, and it does not modify any repository's code license (such as MIT, Apache-2.0, or GPL).
- `robots.txt` is voluntary; sites seeking hard enforcement (`403`) should pair it with edge/server rules or official IP ranges from `https://claude.com/crawling/bots.json`.

## Reversibility (Sunset)

Adoption is voluntary and reversible at any time. When access and crawling practices become reciprocal and transparent, site owners can cleanly remove the block with:

```sh
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh -s -- --uninstall
```

## One-line Adoption

```sh
curl -fsSL https://losdwind.github.io/no-claude-crawlers/install.sh | sh
```

Or cite this policy directly in your existing `robots.txt`:

```txt
# Policy: https://losdwind.github.io/no-claude-crawlers/#policy
```
