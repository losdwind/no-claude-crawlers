#!/usr/bin/env node
import assert from 'node:assert/strict';

const TARGET_BOTS = [
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'Claude-Web',
];

const STRICT_BOTS = [...TARGET_BOTS];
const TRAINING_ONLY_DISALLOW = ['ClaudeBot', 'anthropic-ai', 'Claude-Web'];
const TRAINING_ONLY_ALLOW = ['Claude-SearchBot', 'Claude-User'];

/**
 * Parse robots.txt into RFC 9309-style groups.
 * Consecutive User-agent lines share the same rule list.
 */
export function parseRobotsTxt(content) {
  const groups = [];
  let current = null;
  let seenRuleInGroup = false;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const field = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (field === 'user-agent') {
      if (!value) continue;
      if (!current || seenRuleInGroup) {
        current = { agents: [], rules: [] };
        groups.push(current);
        seenRuleInGroup = false;
      }
      current.agents.push(value.toLowerCase());
    } else if ((field === 'allow' || field === 'disallow') && current) {
      seenRuleInGroup = true;
      // An empty Disallow directive means "allow everything" in robots.txt and
      // should not match any path as a disallow rule.
      if (field === 'disallow' && value === '') continue;
      if (value === '') continue;
      current.rules.push({ type: field, pattern: value });
    }
  }

  return groups;
}

function escapeRegExp(str) {
  return str.replace(/[.+?^{}()|[\]\\]/g, '\\$&');
}

function patternMatchesPath(pattern, path) {
  const anchoredEnd = pattern.endsWith('$');
  const raw = anchoredEnd ? pattern.slice(0, -1) : pattern;
  const regexStr =
    '^' + raw.split('*').map(escapeRegExp).join('.*') + (anchoredEnd ? '$' : '');
  return new RegExp(regexStr).test(path);
}

/**
 * Evaluate whether `userAgent` is allowed to crawl `path` (default '/').
 * Implements RFC 9309 precedence:
 * 1. Most specific matching User-agent group(s) (exact/longest product token match), else '*'.
 * 2. Among matching rules across selected groups, longest matching pattern wins.
 * 3. On equal pattern length, Allow wins over Disallow.
 */
export function isAllowed(groups, userAgent, path = '/') {
  const uaLower = userAgent.toLowerCase();

  let bestAgentLen = -1;
  let matchedGroups = [];

  for (const group of groups) {
    for (const agent of group.agents) {
      if (agent === '*') continue;
      if (uaLower === agent || uaLower.includes(agent)) {
        if (agent.length > bestAgentLen) {
          bestAgentLen = agent.length;
          matchedGroups = [group];
        } else if (agent.length === bestAgentLen) {
          matchedGroups.push(group);
        }
      }
    }
  }

  if (matchedGroups.length === 0) {
    matchedGroups = groups.filter((g) => g.agents.includes('*'));
  }

  if (matchedGroups.length === 0) {
    return { allowed: true, matchedBy: 'none', rule: null };
  }

  const rules = matchedGroups.flatMap((g) => g.rules);
  let bestRule = null;
  let bestLen = -1;

  for (const rule of rules) {
    if (!patternMatchesPath(rule.pattern, path)) continue;
    const len = rule.pattern.length;
    if (
      len > bestLen ||
      (len === bestLen && rule.type === 'allow' && bestRule?.type === 'disallow')
    ) {
      bestLen = len;
      bestRule = rule;
    }
  }

  const matchedBy = bestAgentLen >= 0 ? 'specific' : 'wildcard';
  if (!bestRule) {
    return { allowed: true, matchedBy, rule: null };
  }
  return {
    allowed: bestRule.type === 'allow',
    matchedBy,
    rule: `${bestRule.type === 'allow' ? 'Allow' : 'Disallow'}: ${bestRule.pattern}`,
  };
}

export function evaluateRobots(content, path = '/') {
  const groups = parseRobotsTxt(content);
  const bots = {};

  for (const bot of TARGET_BOTS) {
    bots[bot] = isAllowed(groups, bot, path);
  }

  const allStrictBlocked = STRICT_BOTS.every((b) => !bots[b].allowed);
  const trainingBlocked = TRAINING_ONLY_DISALLOW.every((b) => !bots[b].allowed);
  const searchAndUserAllowed = TRAINING_ONLY_ALLOW.every((b) => bots[b].allowed);
  const anyBlocked = TARGET_BOTS.some((b) => !bots[b].allowed);

  let verdict = 'ALLOWED';
  if (allStrictBlocked) {
    verdict = 'STRICT_BLOCKED';
  } else if (trainingBlocked && searchAndUserAllowed) {
    verdict = 'TRAINING_ONLY_BLOCKED';
  } else if (anyBlocked) {
    verdict = 'PARTIAL';
  }

  return { verdict, bots };
}

function meetsRequirement(verdict, requireMode) {
  if (!requireMode) return true;
  if (requireMode === 'strict') return verdict === 'STRICT_BLOCKED';
  if (requireMode === 'training-only') {
    return verdict === 'TRAINING_ONLY_BLOCKED' || verdict === 'STRICT_BLOCKED';
  }
  throw new Error(`Unknown --require mode: ${requireMode}`);
}

function runSelfTest() {
  const strictFixture = `
    User-agent: *
    Allow: /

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
  `;
  assert.equal(evaluateRobots(strictFixture).verdict, 'STRICT_BLOCKED');

  const trainingFixture = `
    User-agent: *
    Allow: /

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
  `;
  assert.equal(evaluateRobots(trainingFixture).verdict, 'TRAINING_ONLY_BLOCKED');

  const wildcardFallback = `
    User-agent: *
    Disallow: /
  `;
  const wildcardRes = evaluateRobots(wildcardFallback);
  assert.equal(wildcardRes.verdict, 'STRICT_BLOCKED');
  assert.equal(wildcardRes.bots.ClaudeBot.matchedBy, 'wildcard');

  const allowWinsTie = `
    User-agent: claudebot
    Disallow: /
    Allow: /
  `;
  const tieRes = evaluateRobots(allowWinsTie);
  assert.equal(tieRes.bots.ClaudeBot.allowed, true);
  assert.equal(tieRes.verdict, 'ALLOWED');

  const partialFixture = `
    User-agent: ClaudeBot
    Disallow: /
  `;
  assert.equal(evaluateRobots(partialFixture).verdict, 'PARTIAL');

  const emptyRes = evaluateRobots('');
  assert.equal(emptyRes.verdict, 'ALLOWED');

  assert.equal(meetsRequirement('STRICT_BLOCKED', 'strict'), true);
  assert.equal(meetsRequirement('TRAINING_ONLY_BLOCKED', 'strict'), false);
  assert.equal(meetsRequirement('STRICT_BLOCKED', 'training-only'), true);
  assert.equal(meetsRequirement('TRAINING_ONLY_BLOCKED', 'training-only'), true);
  assert.equal(meetsRequirement('PARTIAL', 'training-only'), false);

  const groupedAgents = `
    User-agent: ClaudeBot
    User-agent: Claude-SearchBot
    User-agent: Claude-User
    User-agent: anthropic-ai
    User-agent: Claude-Web
    Disallow: /
  `;
  assert.equal(evaluateRobots(groupedAgents).verdict, 'STRICT_BLOCKED');

  const emptyDisallow = `
    User-agent: ClaudeBot
    Disallow:
  `;
  assert.equal(evaluateRobots(emptyDisallow).bots.ClaudeBot.allowed, true);

  console.log('All self-tests passed.');
}

function normalizeRobotsUrl(input) {
  const withScheme = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const url = new URL(withScheme);
  return `${url.origin}/robots.txt`;
}

function printUsage() {
  console.error(
    'Usage: node scripts/check-site.mjs <domain-or-url> [--json] [--require strict|training-only] [--self-test]'
  );
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    runSelfTest();
    return;
  }

  let jsonOutput = false;
  let requireMode = null;
  let target = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--json') {
      jsonOutput = true;
    } else if (arg === '--require') {
      requireMode = args[++i] ?? null;
      if (!['strict', 'training-only'].includes(requireMode)) {
        printUsage();
        process.exit(2);
      }
    } else if (arg === '-h' || arg === '--help') {
      printUsage();
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      target = arg;
    } else {
      console.error(`Unknown option: ${arg}`);
      printUsage();
      process.exit(2);
    }
  }

  if (!target) {
    printUsage();
    process.exit(2);
  }

  const robotsUrl = normalizeRobotsUrl(target);
  const res = await fetch(robotsUrl, {
    headers: { 'user-agent': 'no-claude-crawlers-checker/1.0' },
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });

  const body = res.status === 404 ? '' : await res.text();
  if (!res.ok && res.status !== 404) {
    throw new Error(`HTTP ${res.status} fetching ${robotsUrl}`);
  }

  const result = evaluateRobots(body, '/');
  const payload = {
    url: robotsUrl,
    httpStatus: res.status,
    verdict: result.verdict,
    bots: result.bots,
  };

  if (jsonOutput) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`URL:     ${robotsUrl} (HTTP ${res.status})`);
    console.log(`Verdict: ${result.verdict}`);
    for (const bot of TARGET_BOTS) {
      const info = result.bots[bot];
      const status = info.allowed ? 'ALLOWED ' : 'BLOCKED ';
      const detail = info.rule ? `${info.matchedBy} (${info.rule})` : info.matchedBy;
      console.log(`  ${bot.padEnd(18)} ${status} [${detail}]`);
    }
  }

  if (!meetsRequirement(result.verdict, requireMode)) {
    process.exit(1);
  }
}

const isDirectRun =
  process.argv[1] && new URL(import.meta.url).pathname === process.argv[1];
if (isDirectRun) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
