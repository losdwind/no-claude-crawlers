#!/usr/bin/env node

const OFFICIAL_FEED = 'https://claude.com/crawling/bots.json';

const IPV4_CIDR_RE =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\/(?:3[0-2]|[12]?\d)$/;
const IPV6_CIDR_RE = /^[0-9a-fA-F:]+\/(?:12[0-8]|1[01]\d|[1-9]?\d)$/;

function isValidCidr(value) {
  if (typeof value !== 'string') return false;
  return IPV4_CIDR_RE.test(value) || IPV6_CIDR_RE.test(value);
}

function formatRules(cidrs, format, creationTime) {
  if (format === 'cidr') {
    return cidrs.join('\n');
  }
  if (format === 'nginx') {
    const lines = [
      `# Anthropic official crawler IPs (creationTime: ${creationTime})`,
      `# Source: ${OFFICIAL_FEED}`,
      ...cidrs.map((cidr) => `deny ${cidr};`),
    ];
    return lines.join('\n');
  }
  if (format === 'caddy') {
    const lines = [
      `# Anthropic official crawler IPs (creationTime: ${creationTime})`,
      `# Source: ${OFFICIAL_FEED}`,
      '@claude_ips {',
      `\tremote_ip ${cidrs.join(' ')}`,
      '}',
      'respond @claude_ips 403',
    ];
    return lines.join('\n');
  }
  if (format === 'cloudflare') {
    return `(ip.src in {${cidrs.join(' ')}})`;
  }
  throw new Error(`Unsupported format: ${format}`);
}

function printUsage() {
  console.error('Usage: node scripts/fetch-ip-rules.mjs [--format cidr|nginx|caddy|cloudflare]');
}

async function main() {
  const args = process.argv.slice(2);
  let format = 'cidr';

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--format') {
      format = args[++i] ?? '';
    } else if (arg === '-h' || arg === '--help') {
      printUsage();
      process.exit(0);
    } else {
      console.error(`Unknown option: ${arg}`);
      printUsage();
      process.exit(2);
    }
  }

  if (!['cidr', 'nginx', 'caddy', 'cloudflare'].includes(format)) {
    printUsage();
    process.exit(2);
  }

  const res = await fetch(OFFICIAL_FEED, {
    headers: { 'user-agent': 'no-claude-crawlers-ip-fetcher/1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${OFFICIAL_FEED}`);
  }

  const data = await res.json();
  if (!Array.isArray(data?.prefixes)) {
    throw new Error('Unexpected bots.json schema: missing prefixes array');
  }

  const cidrs = [];
  for (const entry of data.prefixes) {
    const cidr = entry?.ipv4Prefix ?? entry?.ipv6Prefix;
    if (!cidr) continue;
    if (!isValidCidr(cidr)) {
      throw new Error(`Invalid CIDR in feed: ${String(cidr)}`);
    }
    if (!cidrs.includes(cidr)) cidrs.push(cidr);
  }

  if (cidrs.length === 0) {
    throw new Error('No valid CIDR prefixes found in bots.json');
  }

  const creationTime = typeof data.creationTime === 'string' ? data.creationTime : 'unknown';
  console.log(formatRules(cidrs, format, creationTime));
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
