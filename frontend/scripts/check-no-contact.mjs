// Builds the app with NO_CONTACT=true and fails if anything that leads to me is in the
// output. Run it with `npm run check:no-contact`. See README "No-contact mode".
//
// It scans every text file in dist/ (HTML, JS, CSS, JSON, SVG, source maps) and the names of
// all files, so a contact detail hidden with CSS or left behind a runtime check still fails.
// To scan an existing build without rebuilding: `--no-build [dir]`.
import { execSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const skipBuild = args.includes('--no-build');
const verbose = args.includes('--verbose');
const root = resolve(args.find((arg) => !arg.startsWith('--')) ?? join(appRoot, 'dist'));

if (!skipBuild) {
  // The Reown project id is public and only needs to be non-empty for the build to include
  // AppKit, as a deployment does; the placeholder is used when the shell does not provide one.
  const env = {
    ...process.env,
    NO_CONTACT: 'true',
    VITE_REOWN_PROJECT_ID: process.env.VITE_REOWN_PROJECT_ID || 'check-no-contact',
  };
  execSync('npm run build', { cwd: appRoot, stdio: 'inherit', env });
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The normal deployments of my sites. Each has a no-contact deployment on its `showcase.`
// subdomain, which is the only form allowed in this build.
const NORMAL_DOMAINS = [
  'ashwinarora.com',
  'daosender.com',
  'hltools.tech',
  'ashdex.app',
  'lizardpoisonspock.com',
  'hyperliquidwrapped.com',
];

const FORBIDDEN = [
  { name: 'mailto:', pattern: /mailto:/gi },
  { name: 'github.com/ashwinarora', pattern: /github\.com\/ashwinarora/gi },
  { name: 'linkedin', pattern: /linkedin/gi },
  // As a host: `x.com/…`. The lookbehind keeps minified code such as `ax.com/` out of it.
  { name: 'x.com link', pattern: /(?<![a-z0-9.-])x\.com\//gi },
  // As a host: `t.me/…` or `//t.me`. Not the minified property access `t.me`.
  { name: 't.me link', pattern: /(?<![a-z0-9.-])t\.me\/|\/\/t\.me(?![a-z0-9-])/gi },
  { name: 'discord', pattern: /discord/gi },
  { name: 'cal.com', pattern: /(?<![a-z0-9.-])cal\.com(?![a-z0-9-])/gi },
  { name: 'calendly', pattern: /calendly/gi },
  { name: 'open source', pattern: /open[- ]source/gi },
  ...NORMAL_DOMAINS.map((domain) => ({
    name: `normal domain ${domain}`,
    pattern: new RegExp(`(?<!showcase\\.)(?<![a-z0-9-])${escapeRegExp(domain)}`, 'gi'),
  })),
];

// Matches that are known not to be contact details: strings shipped inside third-party
// libraries, which the app never renders. Every entry is a hole in the check, so each one is
// tied to
//   what     the forbidden pattern it excuses,
//   file     the chunk it may appear in (path under dist/, content hash left open),
//   context  the library code the match must be part of: a hit is excused only when a
//            match of this expression contains it, within CONTEXT characters either side,
//   why      one line on what the string is.
// An entry that excuses nothing fails the check: delete it. Never add an entry for something
// this repo's own code produces, and never widen `context` to a bare word.
const CONTEXT = 60;
const HASH = '[\\w-]{8}';
const chunk = (...names) => new RegExp(`^assets/(?:${names.map(escapeRegExp).join('|')})-${HASH}\\.js$`);
const ALLOWED = [
  {
    what: 'discord',
    file: chunk('ApiController', 'wui-list-social'),
    context:
      /socials:\[`google`,`x`,`discord`,`farcaster`,`github`,`apple`,`facebook`\]|DEFAULT_SOCIALS:\[`google`,`x`,`farcaster`,`discord`,`apple`,`github`,`facebook`\]|provider:[\w$]+\.enum\(\[`google`,`github`,`apple`,`facebook`,`x`,`discord`\]\)/,
    why: "AppKit's lists of social-login provider ids; social login is off here (socials: false in src/config/appkit.ts)",
  },
  {
    what: 'discord',
    file: chunk('ApiController', 'exports'),
    context: /===`discord`&&[\w$.]+\.endsWith\(`0`\)/,
    why: 'AppKit trims the old discriminator from a Discord social-login username',
  },
  {
    what: 'discord',
    file: chunk('wui-text'),
    context: /\bcursor:[\w$`]+,discord:[\w$`]+,ethereum:/,
    why: "AppKit's icon set: Discord's slot in the alphabetical icon registry",
  },
  {
    what: 'discord',
    file: chunk('data-capture'),
    context: /`wallet`,`discord`,`mobile`/,
    why: "icon names in the illustration of AppKit's email-capture view, which is off here (email: false in src/config/appkit.ts)",
  },
  {
    what: 'discord',
    file: chunk('dist'),
    context: /\.DISCORD=`DISCORD`/,
    why: "Safe Apps SDK enum for a Safe app's own profile links (SafeAppSocialPlatforms), bundled with wagmi's Safe connector",
  },
  {
    what: 't.me link',
    file: chunk('SIWXUtil'),
    context: /\.startsWith\(`https:\/\/t\.me`\)/,
    why: "WalletConnect tests whether a wallet's own deep link is a Telegram mini app; a comparison, not a link",
  },
  {
    what: 'linkedin',
    file: chunk('dist'),
    context: /\/\(lbbrowser\)\/i,\/\\\\\[\(linkedin\)app\\\\\]\/i/,
    why: 'ua-parser-js user-agent rule for the LinkedIn in-app browser, bundled with the wallet connector SDKs',
  },
].map((entry) => ({ ...entry, context: new RegExp(entry.context.source, 'g') }));

const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.xml', '.txt', '.svg', '.map', '.webmanifest', '.md']);
const HTML_ENTRIES = ['index.html', 'how-it-works/index.html'];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])),
  );
  return files.flat();
}

const used = new Set();
const allowedBy = (file, what, window, start, end) => {
  const entry = ALLOWED.find(
    (allowed) =>
      allowed.what === what &&
      allowed.file.test(file) &&
      [...window.matchAll(allowed.context)].some((m) => m.index <= start && m.index + m[0].length >= end),
  );
  if (entry) used.add(entry);
  return entry;
};

const findings = [];
let excused = 0;
const scan = (file, what, pattern, text, where = '') => {
  for (const hit of text.matchAll(pattern)) {
    const from = Math.max(0, hit.index - CONTEXT);
    const window = text.slice(from, hit.index + hit[0].length + CONTEXT);
    const context = window.replace(/\s+/g, ' ');
    if (allowedBy(file, what, window, hit.index - from, hit.index - from + hit[0].length)) {
      excused += 1;
      if (verbose) console.log(`  allowed  ${file}: ${what}${where}: …${context}…`);
      continue;
    }
    findings.push({ file, what: what + where, match: hit[0], context });
  }
};

const files = await walk(root);
let scanned = 0;

for (const path of files) {
  const file = relative(root, path).split('\\').join('/');
  for (const { name: what, pattern } of FORBIDDEN) scan(file, what, pattern, file, ' (file name)');
  if (!TEXT.has(extname(path).toLowerCase())) continue;
  scanned += 1;
  const text = await readFile(path, 'utf8');
  for (const { name: what, pattern } of FORBIDDEN) scan(file, what, pattern, text);
}

for (const entry of HTML_ENTRIES) {
  const html = await readFile(join(root, entry), 'utf8').catch(() => '');
  if (!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) {
    findings.push({ file: entry, what: 'missing noindex', match: '<meta name="robots" content="noindex…">' });
  }
}

const unused = ALLOWED.filter((allowed) => !used.has(allowed));

if (findings.length > 0 || unused.length > 0) {
  console.error(`\ncheck:no-contact FAILED — ${findings.length} finding(s) in ${root}\n`);
  for (const finding of findings) {
    console.error(`  ${finding.file}: ${finding.what}: ${JSON.stringify(finding.match)}`);
    if (finding.context) console.error(`      …${finding.context}…`);
  }
  for (const allowed of unused) {
    console.error(`  allowlist entry matched nothing, delete it: ${allowed.what} in ${allowed.file} (${allowed.why})`);
  }
  console.error(
    '\nTake cross-site links from src/lib/noContact.ts and gate contact UI on NO_CONTACT. Allowlist only third-party library strings.',
  );
  process.exit(1);
}

console.log(
  `check:no-contact passed — ${scanned} text files and ${files.length} file names scanned in ${root}, ${excused} third-party match(es) allowed by ${ALLOWED.length} allowlist entries`,
);
