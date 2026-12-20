# Adopters

Websites using `no-claude-crawlers` rules in `robots.txt` or at the edge.

| Site | Mode | Added |
| --- | --- | --- |

## Add your site

1. Deploy either `strict` or `training-only` rules.
2. Verify with:
   ```bash
   node scripts/check-site.mjs yourdomain.com --require strict
   # or: --require training-only
   ```
3. Open a pull request adding one row to the table above (keep rows sorted alphabetically by domain).
