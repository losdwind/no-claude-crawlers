import type { MetadataRoute } from 'next';

// Place at src/app/robots.ts (or app/robots.ts).
// Strict mode: blocks all active and legacy Anthropic/Claude crawlers.
const claudeCrawlers = [
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'Claude-Web',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
      ...claudeCrawlers.map((userAgent) => ({
        userAgent,
        disallow: '/',
      })),
    ],
    sitemap: 'https://example.com/sitemap.xml',
  };
}
