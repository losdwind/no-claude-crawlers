import type { MetadataRoute } from 'next';

// Place at src/app/robots.ts (or app/robots.ts).
// Training-only mode: blocks ClaudeBot and legacy tokens while allowing
// Claude-SearchBot and Claude-User.
const blockedClaudeCrawlers = ['ClaudeBot', 'anthropic-ai', 'Claude-Web'];
const allowedClaudeCrawlers = ['Claude-SearchBot', 'Claude-User'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
      ...blockedClaudeCrawlers.map((userAgent) => ({
        userAgent,
        disallow: '/',
      })),
      ...allowedClaudeCrawlers.map((userAgent) => ({
        userAgent,
        allow: '/',
      })),
    ],
    sitemap: 'https://example.com/sitemap.xml',
  };
}
