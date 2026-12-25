#!/usr/bin/env node
/**
 * audit-games-catalog.mjs
 *
 * Automated catalog audit for `public/games/{subject}/` entries.
 * Scans playable folder games (with `index.html`) and single-file `.html` games
 * (excluding `_template*`, framework/asset dirs, `*-media.html`, `*-worksheet.html`),
 * detects SDK/Versus/Match/Sound/Juice/Phaser/Godot/AR/3D/Orient/Engine/React/Canvas/Cover signals,
 * applies optional `docs/game-evolution/tier-overrides.json`, and writes
 * `docs/game-evolution/catalog-manifest.{json,md}` unless `--dry-run` is passed.
 *
 * USAGE:
 *   pnpm audit:games-catalog
 *   pnpm audit:games-catalog -- --dry-run
 *   pnpm audit:games-catalog -- --strict-catalog
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, '..');

const EXCLUDED_TOP_DIRS = new Set([
  'engine',
  'media-lab-assets',
  'ar-calibration',
  'vendor',
  'godot-runtime',
]);

const DEFAULT_TIER_A_GODOT = new Set([
  'math/math-survivors',
  'thai/thai-mario-vocab',
]);

const DEFAULT_TIER_B_SLUGS = new Set([
  'multiply-race',
  'math-runner',
  '24',
  'math-jumper',
  'pizza-master-chef',
  'tank-commander',
  'energy-rocket',
  'waste-sort',
  'vocab-race',
  'spelling',
]);

const ALL_TIERS = [
  'archive-duplicate',
  'reclassify-media',
  'tier-a-godot',
  'tier-b-web-flagship',
  'tier-c-engine-candidate',
  'tier-c-retrofit',
];

const PLACEHOLDER_SLUGS = new Set(['placeholder-slug', 'TODO-CHANGE-ME', 'CHANGE-ME']);
const COVER_EXT_RE = /\.(svg|png|jpe?g|webp)$/i;
const RATIO_16_9 = 16 / 9;
const RATIO_TOLERANCE = 0.03;

function toPosix(p) {
  return String(p || '').replaceAll('\\', '/');
}

function isExcludedTopDir(name) {
  return name.startsWith('_template') || EXCLUDED_TOP_DIRS.has(name);
}

function loadOverrides(rootDir, opts = {}) {
  if (opts.overrides && typeof opts.overrides === 'object') {
    return normalizeOverrides(opts.overrides);
  }
  const overridesPath = opts.overridesPath ?? join(rootDir, 'docs', 'game-evolution', 'tier-overrides.json');
  if (!existsSync(overridesPath)) {
    return normalizeOverrides({});
  }
  const raw = JSON.parse(readFileSync(overridesPath, 'utf8'));
  return normalizeOverrides(raw);
}

function normalizeOverrides(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const rawEngineCandidates = obj.engineCandidates;
  const engineCandidates = Array.isArray(rawEngineCandidates)
    ? new Set(rawEngineCandidates)
    : rawEngineCandidates && typeof rawEngineCandidates === 'object'
      ? new Set(Object.keys(rawEngineCandidates))
      : new Set();
  return {
    duplicates: obj.duplicates && typeof obj.duplicates === 'object' ? obj.duplicates : {},
    reclassifyMedia: new Set(Array.isArray(obj.reclassifyMedia) ? obj.reclassifyMedia : []),
    tierAGodot: new Set(Array.isArray(obj.tierAGodot) ? obj.tierAGodot : []),
    tierBWebFlagship: new Set(Array.isArray(obj.tierBWebFlagship) ? obj.tierBWebFlagship : []),
    engineCandidates,
  };
}

function collectGameScripts(html, dir) {
  let extra = '';
  for (const m of html.matchAll(/<script\b[^>]*\ssrc=["']([^"']+)["'][^>]*><\/script>/gi)) {
    const rawSrc = m[1].split(/[?#]/)[0];
    if (!rawSrc || /^https?:|^\/\/|^\//i.test(rawSrc)) continue;
    const target = resolve(dir, rawSrc);
    const rel = relative(dir, target);
    if (rel.startsWith('..') || !existsSync(target)) continue;
    try {
      if (statSync(target).isFile()) {
        extra += `\n/* ${rawSrc} */\n` + readFileSync(target, 'utf8');
      }
    } catch {
      // ignore unreadable sibling scripts
    }
  }
  return extra ? html + extra : html;
}

function walkFolderStats(dir) {
  let payloadBytes = 0;
  let godotWasmBytes = 0;
  let godotWasmFileCount = 0;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return { payloadBytes, godotWasmBytes, godotWasmFileCount };
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = walkFolderStats(full);
      payloadBytes += sub.payloadBytes;
      godotWasmBytes += sub.godotWasmBytes;
      godotWasmFileCount += sub.godotWasmFileCount;
    } else if (entry.isFile()) {
      let size = 0;
      try {
        size = statSync(full).size;
      } catch {
        continue;
      }
      payloadBytes += size;
      if (/\.wasm$/i.test(entry.name)) {
        godotWasmBytes += size;
        godotWasmFileCount += 1;
      }
    }
  }
  return { payloadBytes, godotWasmBytes, godotWasmFileCount };
}

function detectDeclaredSlug(scanSource) {
  const m =
    scanSource.match(/const\s+GAME_SLUG\s*=\s*['"]([^'"]+)['"]/) ||
    scanSource.match(/\bSLUG\s*:\s*['"]([^'"]+)['"]/) ||
    scanSource.match(/setSlug\(\s*['"]([^'"]+)['"]\s*\)/);
  if (!m) return null;
  const candidate = m[1].trim();
  if (!candidate || PLACEHOLDER_SLUGS.has(candidate)) return null;
  return candidate;
}

/** Read width/height from PNG/JPEG/WebP/SVG via magic bytes and headers. */
function readImageSize(filePath) {
  let buf;
  try {
    buf = readFileSync(filePath);
  } catch {
    return null;
  }
  // PNG: 89 50 4E 47 ... IHDR width@16 height@20 (BE)
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  // WebP: RIFF....WEBP followed by VP8X, VP8 (lossy), or VP8L (lossless) chunk
  if (
    buf.length >= 25 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    }
    if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === 'VP8L' && buf[20] === 0x2f) {
      const bits = buf.readUInt32LE(21);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  // JPEG: FF D8 ... SOF marker (C0-CF except C4/C8/CC) -> height@+5 width@+7 (BE)
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      if (m === 0xd8 || m === 0xd9 || (m >= 0xd0 && m <= 0xd7)) {
        i += 2;
        continue;
      }
      if (i + 4 > buf.length) break;
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return null;
  }
  // SVG (text): viewBox="0 0 W H" first, otherwise width/height attributes
  const head = buf.slice(0, 4000).toString('utf8');
  if (head.includes('<svg')) {
    const text = buf.toString('utf8');
    const vb = text.match(/viewBox\s*=\s*["']\s*[\d.+-]+\s+[\d.+-]+\s+([\d.]+)\s+([\d.]+)/i);
    if (vb) return { w: parseFloat(vb[1]), h: parseFloat(vb[2]) };
    const w = text.match(/\bwidth\s*=\s*["']?([\d.]+)/i);
    const h = text.match(/\bheight\s*=\s*["']?([\d.]+)/i);
    if (w && h) return { w: parseFloat(w[1]), h: parseFloat(h[1]) };
  }
  return null;
}

function findCover(dir, slugs, isFolder) {
  let files;
  try {
    files = readdirSync(dir);
  } catch {
    return null;
  }
  const normSlugs = [...new Set(slugs.filter(Boolean).map((s) => String(s).toLowerCase()))];
  const candidates = files.filter(
    (name) => COVER_EXT_RE.test(name) && (isFolder ? /(?:^cover|[-_]cover)\./i.test(name) : /[-_]cover\./i.test(name))
  );
  const pick =
    candidates.find((name) => {
      const lower = name.toLowerCase();
      return normSlugs.some((s) => lower.startsWith(`${s}-cover.`) || lower.startsWith(`${s}_cover.`));
    }) || (isFolder ? candidates.find((name) => /^cover\./i.test(name)) : undefined);
  if (!pick) return null;
  const size = readImageSize(join(dir, pick));
  return { name: pick, w: size?.w ?? 0, h: size?.h ?? 0 };
}

function assignTiers(entries, overrides) {
  // Pass 1: archive-duplicate (takes priority) and reclassify-media
  for (const entry of entries) {
    const baseKey = `${entry.subject}/${entry.slug}`;
    if (Object.prototype.hasOwnProperty.call(overrides.duplicates, entry.entryId)) {
      entry.tier = 'archive-duplicate';
      entry.eligibleForUpgrade = false;
      entry.duplicateOf = overrides.duplicates[entry.entryId];
      continue;
    }
    if (
      entry.isTeachingMedia ||
      overrides.reclassifyMedia.has(entry.entryId) ||
      overrides.reclassifyMedia.has(baseKey)
    ) {
      entry.tier = 'reclassify-media';
      entry.eligibleForUpgrade = false;
      continue;
    }
    entry.eligibleForUpgrade = true;
  }

  // Group surviving playable entries by subject/slug to prevent fallback double-counting
  const survivorsByBase = new Map();
  for (const entry of entries) {
    if (!entry.eligibleForUpgrade) continue;
    const baseKey = `${entry.subject}/${entry.slug}`;
    if (!survivorsByBase.has(baseKey)) survivorsByBase.set(baseKey, []);
    survivorsByBase.get(baseKey).push(entry);
  }

  // Pass 2: assign exact overrides first, then fallback matching without double-counting
  const exactAssignedBases = new Set();
  for (const entry of entries) {
    if (!entry.eligibleForUpgrade) continue;
    const baseKey = `${entry.subject}/${entry.slug}`;
    if (overrides.tierAGodot.has(entry.entryId)) {
      entry.tier = 'tier-a-godot';
      exactAssignedBases.add(baseKey);
    } else if (overrides.tierBWebFlagship.has(entry.entryId)) {
      entry.tier = 'tier-b-web-flagship';
      exactAssignedBases.add(baseKey);
    } else if (overrides.engineCandidates.has(entry.entryId)) {
      entry.tier = 'tier-c-engine-candidate';
      exactAssignedBases.add(baseKey);
    }
  }

  for (const [baseKey, group] of survivorsByBase) {
    // Prefer #folder as the single fallback representative if both #folder and #single survive
    const preferred = group.find((e) => e.kind === 'folder') || group[0];
    const hasExactTierOverride = exactAssignedBases.has(baseKey);

    for (const entry of group) {
      if (entry.tier) continue;
      const isPreferred = entry === preferred;
      const godotSignal = entry.usesGodot || entry.godotWasmBytes > 0;
      const fallbackTierA =
        !hasExactTierOverride &&
        isPreferred &&
        (overrides.tierAGodot.has(baseKey) || DEFAULT_TIER_A_GODOT.has(baseKey));
      const fallbackTierB =
        !hasExactTierOverride &&
        isPreferred &&
        (overrides.tierBWebFlagship.has(baseKey) || DEFAULT_TIER_B_SLUGS.has(entry.slug));
      const fallbackEngine =
        (!hasExactTierOverride && overrides.engineCandidates.has(baseKey)) ||
        entry.usesPhaser ||
        entry.usesEngine;

      if (godotSignal || fallbackTierA) {
        entry.tier = 'tier-a-godot';
      } else if (fallbackTierB) {
        entry.tier = 'tier-b-web-flagship';
      } else if (fallbackEngine) {
        entry.tier = 'tier-c-engine-candidate';
      } else {
        entry.tier = 'tier-c-retrofit';
      }
    }
  }
}

export function getStrictViolations(entries) {
  return entries.filter(
    (entry) =>
      entry.eligibleForUpgrade &&
      (!entry.usesSdk || !entry.usesVersus || !entry.usesSound || !entry.usesJuice)
  );
}

function buildSummary(entries, totalGodotWasmFiles) {
  const bySubject = {};
  const byTier = Object.fromEntries(ALL_TIERS.map((t) => [t, 0]));
  let eligibleCount = 0;
  let duplicateCount = 0;
  let reclassifyMediaCount = 0;
  let missingSdkCount = 0;
  let missingVersusCount = 0;
  let matchOnlyCount = 0;
  let soloOnlyCount = 0;
  let missingSoundCount = 0;
  let missingJuiceCount = 0;
  let missingCoverCount = 0;
  let badCoverRatioCount = 0;
  let usesGodotCount = 0;
  let usesPhaserCount = 0;
  let usesArCount = 0;
  let uses3dCount = 0;
  let usesOrientCount = 0;
  let usesEngineCount = 0;
  let usesReactCount = 0;
  let hasCanvasCount = 0;
  let godotWasmBytes = 0;
  let totalPayloadBytes = 0;

  for (const entry of entries) {
    bySubject[entry.subject] = (bySubject[entry.subject] || 0) + 1;
    byTier[entry.tier] = (byTier[entry.tier] || 0) + 1;
    godotWasmBytes += entry.godotWasmBytes;
    totalPayloadBytes += entry.payloadBytes;

    if (entry.usesGodot) usesGodotCount++;
    if (entry.usesPhaser) usesPhaserCount++;
    if (entry.usesAr) usesArCount++;
    if (entry.uses3d) uses3dCount++;
    if (entry.usesOrient) usesOrientCount++;
    if (entry.usesEngine) usesEngineCount++;
    if (entry.usesReact) usesReactCount++;
    if (entry.hasCanvas) hasCanvasCount++;

    if (entry.tier === 'archive-duplicate') duplicateCount++;
    if (entry.tier === 'reclassify-media') reclassifyMediaCount++;

    if (entry.eligibleForUpgrade) {
      eligibleCount++;
      if (!entry.usesSdk) missingSdkCount++;
      if (!entry.usesVersus) missingVersusCount++;
      if (entry.usesMatchOnly) matchOnlyCount++;
      if (!entry.usesVersus && !entry.usesMatchOnly) soloOnlyCount++;
      if (!entry.usesSound) missingSoundCount++;
      if (!entry.usesJuice) missingJuiceCount++;
      if (!entry.hasCover) missingCoverCount++;
      else if (!entry.coverRatioOk) badCoverRatioCount++;
    }
  }

  const sortedBySubject = Object.fromEntries(
    Object.entries(bySubject).sort((a, b) => a[0].localeCompare(b[0]))
  );

  return {
    totalEntries: entries.length,
    eligibleCount,
    duplicateCount,
    reclassifyMediaCount,
    bySubject: sortedBySubject,
    byTier,
    missingSdkCount,
    missingVersusCount,
    matchOnlyCount,
    soloOnlyCount,
    missingSoundCount,
    missingJuiceCount,
    missingCoverCount,
    badCoverRatioCount,
    usesGodotCount,
    usesPhaserCount,
    usesArCount,
    uses3dCount,
    usesOrientCount,
    usesEngineCount,
    usesReactCount,
    hasCanvasCount,
    godotWasmFileCount: totalGodotWasmFiles,
    godotWasmBytes,
    totalPayloadBytes,
    strictViolationCount: getStrictViolations(entries).length,
  };
}

export function scanCatalog(rootDir, opts = {}) {
  const gamesDir = join(rootDir, 'public', 'games');
  const overrides = loadOverrides(rootDir, opts);
  const entries = [];
  let totalGodotWasmFiles = 0;

  if (!existsSync(gamesDir)) {
    const summary = buildSummary(entries, 0);
    return { generatedAt: new Date().toISOString(), summary, entries };
  }

  const subjectDirs = readdirSync(gamesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !isExcludedTopDir(d.name))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  for (const subject of subjectDirs) {
    const subjectDir = join(gamesDir, subject);
    const items = readdirSync(subjectDir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    for (const item of items) {
      let kind;
      let slug;
      let htmlPath;
      let coverDir;
      let payloadBytes = 0;
      let godotWasmBytes = 0;

      if (item.isDirectory()) {
        const gameDir = join(subjectDir, item.name);
        const indexHtml = join(gameDir, 'index.html');
        if (!existsSync(indexHtml)) continue;
        kind = 'folder';
        slug = item.name;
        htmlPath = indexHtml;
        coverDir = gameDir;
        const stats = walkFolderStats(gameDir);
        payloadBytes = stats.payloadBytes;
        godotWasmBytes = stats.godotWasmBytes;
        totalGodotWasmFiles += stats.godotWasmFileCount;
      } else if (item.isFile()) {
        const name = item.name;
        if (!name.endsWith('.html')) continue;
        if (name.startsWith('_template')) continue;
        if (name.endsWith('-media.html') || name.endsWith('-worksheet.html')) continue;
        kind = 'single';
        slug = name.slice(0, -'.html'.length);
        htmlPath = join(subjectDir, name);
        coverDir = subjectDir;
        payloadBytes = statSync(htmlPath).size;
      } else {
        continue;
      }

      const html = readFileSync(htmlPath, 'utf8');
      const scanSource = kind === 'folder' ? collectGameScripts(html, coverDir) : html;
      const declaredSlug = detectDeclaredSlug(scanSource);
      const cover = findCover(coverDir, [declaredSlug, slug], kind === 'folder');
      const hasCover = Boolean(cover);
      const coverRatioOk = Boolean(
        cover && cover.w > 0 && cover.h > 0 && Math.abs(cover.w / cover.h - RATIO_16_9) <= RATIO_TOLERANCE
      );

      const usesSdk =
        /kampai-sdk\.js/i.test(html) ||
        /KAMPAI\s*\.\s*(submitScore|setSlug|onReady|goHome)/.test(scanSource);
      const usesVersus =
        /kampai-versus\.js/i.test(html) || /KampaiVersus\s*\.\s*create\s*\(/.test(scanSource);
      const usesMatch =
        /kampai-match\.js/i.test(html) || /KampaiMatch\s*\.\s*create\s*\(/.test(scanSource);
      const usesMatchOnly = !usesVersus && usesMatch;
      const kampaiAliases = [...scanSource.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:(?:window|root|globalThis)\s*\.\s*)?KAMPAI\b/g)].map((m) => m[1]);
      const hasAliasedSound = kampaiAliases.some((alias) => {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\s*\\.\\s*sound\\b`).test(scanSource);
      });
      const isGodotWrapper = /kampai-godot-loader\.js|KampaiGodot\s*\.\s*boot/.test(scanSource);
      const hasGodotAudioMixer =
        isGodotWrapper &&
        ((/\bvol-bgm\b/.test(scanSource) && /\bvol-sfx\b/.test(scanSource)) ||
          (/\bbgmVol\b/.test(scanSource) && /\bsfxVol\b/.test(scanSource)));
      const usesSound = /KAMPAI\s*\.\s*sound\b/.test(scanSource) || hasAliasedSound || hasGodotAudioMixer;
      const usesJuice =
        /kampai-juice\.js/i.test(scanSource) ||
        /\bKampaiJuice\b/.test(scanSource) ||
        (isGodotWrapper && /\breduceShake\b/.test(scanSource));
      const usesPhaser = /\bphaser\b/i.test(scanSource);
      const usesGodot =
        godotWasmBytes > 0 || /godot(?:-canvas|-engine|\.js|\.wasm|\.pck|\s+4)/i.test(html);
      const usesAr = /kampai-ar\.js|KampaiAR|kampai-hands\.js|KampaiHands/i.test(scanSource);
      const uses3d = /kampai-3d\.js|Kampai3D/i.test(scanSource);
      const usesOrient = /kampai-orient\.js|KampaiOrient/i.test(scanSource);
      const usesEngine = /games\/engine\//i.test(scanSource);
      const usesReact =
        /<script\b[^>]*type=["']text\/babel["']/i.test(html) ||
        /<script\b[^>]*\bsrc=["'][^"']*react(?:-dom)?[@./-][^"']*["']/i.test(html);
      const hasCanvas = /<canvas\b/i.test(scanSource);
      const isTeachingMedia =
        /<meta\s+name=["']kampai-content-kind["']\s+content=["']teaching-media["']\s*\/?\s*>/i.test(html) ||
        /media-lab-runtime\.js/i.test(html);

      const relPath = toPosix(relative(rootDir, htmlPath));
      const encodedSubject = encodeURIComponent(subject);
      const externalUrl =
        kind === 'folder'
          ? `/games/${encodedSubject}/${encodeURIComponent(slug)}/index.html`
          : `/games/${encodedSubject}/${encodeURIComponent(`${slug}.html`)}`;

      entries.push({
        entryId: `${subject}/${slug}#${kind}`,
        subject,
        slug,
        kind,
        relPath,
        externalUrl,
        usesSdk,
        usesVersus,
        usesMatchOnly,
        usesSound,
        usesJuice,
        usesPhaser,
        usesGodot,
        godotWasmBytes,
        usesAr,
        uses3d,
        usesOrient,
        usesEngine,
        usesReact,
        hasCanvas,
        isTeachingMedia,
        hasCover,
        coverRatioOk,
        payloadBytes,
        tier: '',
        eligibleForUpgrade: true,
        duplicateOf: null,
      });
    }
  }

  assignTiers(entries, overrides);
  entries.sort((a, b) => a.entryId.localeCompare(b.entryId));
  const summary = buildSummary(entries, totalGodotWasmFiles);

  return {
    generatedAt: new Date().toISOString(),
    summary,
    entries,
  };
}

function formatBytes(bytes) {
  return `${bytes.toLocaleString('en-US')} B`;
}

function buildManifestMarkdown(manifest) {
  const { generatedAt, summary, entries } = manifest;
  const lines = [
    '# Kampai Games Catalog Manifest',
    '',
    `- **Generated:** ${generatedAt}`,
    `- **Total entries:** ${summary.totalEntries} (eligible: ${summary.eligibleCount}, duplicates: ${summary.duplicateCount}, media: ${summary.reclassifyMediaCount})`,
    `- **Gaps (eligible only):** NO-SDK=${summary.missingSdkCount}, NO-SND=${summary.missingSoundCount}, NO-VERSUS=${summary.missingVersusCount}, SOLO-ONLY=${summary.soloOnlyCount}, MATCH-ONLY=${summary.matchOnlyCount}, NO-JUICE=${summary.missingJuiceCount}`,
    `- **Covers (eligible only):** MISSING-COVER=${summary.missingCoverCount}, BAD-COVER-RATIO=${summary.badCoverRatioCount}`,
    `- **Godot .wasm payload:** ${summary.godotWasmBytes.toLocaleString('en-US')} bytes across ${summary.godotWasmFileCount} file(s)`,
    `- **Total catalog payload:** ${summary.totalPayloadBytes.toLocaleString('en-US')} bytes`,
    `- **Strict catalog violations:** ${summary.strictViolationCount}`,
    '',
    '## By Tier',
    '',
    '| Tier | Count | Eligible |',
    '|---|---:|---|',
  ];

  for (const tier of ALL_TIERS) {
    const eligible = tier !== 'archive-duplicate' && tier !== 'reclassify-media';
    lines.push(`| \`${tier}\` | ${summary.byTier[tier] || 0} | ${eligible ? 'yes' : 'no'} |`);
  }

  lines.push(
    '',
    '## By Subject',
    '',
    '| Subject | Total | Eligible | NO-SDK | NO-SND | SOLO-ONLY | MATCH-ONLY | NO-JUICE |',
    '|---|---:|---:|---:|---:|---:|---:|---:|'
  );

  for (const [subject, total] of Object.entries(summary.bySubject)) {
    const subEntries = entries.filter((e) => e.subject === subject);
    const eligible = subEntries.filter((e) => e.eligibleForUpgrade);
    lines.push(
      `| ${subject} | ${total} | ${eligible.length} | ${eligible.filter((e) => !e.usesSdk).length} | ${eligible.filter((e) => !e.usesSound).length} | ${eligible.filter((e) => !e.usesVersus && !e.usesMatchOnly).length} | ${eligible.filter((e) => e.usesMatchOnly).length} | ${eligible.filter((e) => !e.usesJuice).length} |`
    );
  }

  lines.push(
    '',
    '## Tier A (Godot) & Tier B (Web Flagship)',
    '',
    '| Entry | Tier | SDK | Versus | Sound | Juice | Cover 16:9 | Godot WASM |',
    '|---|---|---|---|---|---|---|---:|'
  );

  for (const e of entries.filter((x) => x.tier === 'tier-a-godot' || x.tier === 'tier-b-web-flagship')) {
    lines.push(
      `| \`${e.entryId}\` | \`${e.tier}\` | ${e.usesSdk ? 'yes' : 'no'} | ${e.usesVersus ? 'yes' : e.usesMatchOnly ? 'match-only' : 'no'} | ${e.usesSound ? 'yes' : 'no'} | ${e.usesJuice ? 'yes' : 'no'} | ${e.hasCover ? (e.coverRatioOk ? 'ok' : 'bad') : 'missing'} | ${e.godotWasmBytes.toLocaleString('en-US')} |`
    );
  }

  lines.push(
    '',
    '## Full Catalog',
    '',
    '| Entry | Tier | SDK | Versus | MatchOnly | Sound | Juice | Cover | Godot WASM | Payload | Duplicate Of |',
    '|---|---|---|---|---|---|---|---|---:|---:|---|'
  );

  for (const e of entries) {
    const coverCell = e.hasCover ? (e.coverRatioOk ? 'ok' : 'bad-ratio') : 'missing';
    lines.push(
      `| \`${e.entryId}\` | \`${e.tier}\` | ${e.usesSdk ? 'Y' : 'N'} | ${e.usesVersus ? 'Y' : 'N'} | ${e.usesMatchOnly ? 'Y' : 'N'} | ${e.usesSound ? 'Y' : 'N'} | ${e.usesJuice ? 'Y' : 'N'} | ${coverCell} | ${e.godotWasmBytes.toLocaleString('en-US')} | ${formatBytes(e.payloadBytes)} | ${e.duplicateOf ? `\`${e.duplicateOf}\`` : '-'} |`
    );
  }
  lines.push('');
  return lines.join('\n');
}

function runCli(args) {
  const dryRun = args.includes('--dry-run');
  const strictCatalog = args.includes('--strict-catalog');
  const rootArg = args.find((a) => a.startsWith('--root='));
  const rootDir = rootArg ? resolve(rootArg.slice('--root='.length)) : REPO_ROOT;

  const manifest = scanCatalog(rootDir);
  const { summary, entries } = manifest;

  console.log(`\n=== Kampai Games Catalog Audit (${summary.totalEntries} entries) ===`);
  console.log(`Eligible: ${summary.eligibleCount} | Duplicates: ${summary.duplicateCount} | Media: ${summary.reclassifyMediaCount}`);
  console.log(
    `Gaps (eligible): NO-SDK=${summary.missingSdkCount} NO-SND=${summary.missingSoundCount} SOLO-ONLY=${summary.soloOnlyCount} MATCH-ONLY=${summary.matchOnlyCount} NO-JUICE=${summary.missingJuiceCount}`
  );
  console.log(
    `Covers (eligible): MISSING=${summary.missingCoverCount} BAD-RATIO=${summary.badCoverRatioCount}`
  );
  console.log(
    `Godot WASM: ${summary.godotWasmBytes.toLocaleString('en-US')} bytes across ${summary.godotWasmFileCount} file(s)`
  );
  console.log('By Tier:');
  for (const tier of ALL_TIERS) {
    console.log(`  ${tier.padEnd(26)} ${summary.byTier[tier] || 0}`);
  }

  if (!dryRun) {
    const outDir = join(rootDir, 'docs', 'game-evolution');
    mkdirSync(outDir, { recursive: true });
    const jsonPath = join(outDir, 'catalog-manifest.json');
    const mdPath = join(outDir, 'catalog-manifest.md');
    writeFileSync(jsonPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    writeFileSync(mdPath, buildManifestMarkdown(manifest), 'utf8');
    console.log(`\nWrote:\n  ${toPosix(relative(rootDir, jsonPath))}\n  ${toPosix(relative(rootDir, mdPath))}`);
  } else {
    console.log('\n(dry-run: skipped writing catalog-manifest.json / catalog-manifest.md)');
  }

  if (strictCatalog) {
    const violations = getStrictViolations(entries);
    if (violations.length > 0) {
      console.error(`\nSTRICT-CATALOG FAIL: ${violations.length} eligible entry(s) missing SDK/Versus/Sound/Juice:`);
      for (const v of violations.slice(0, 20)) {
        const missing = [
          !v.usesSdk && 'SDK',
          !v.usesVersus && 'Versus',
          !v.usesSound && 'Sound',
          !v.usesJuice && 'Juice',
        ].filter(Boolean);
        console.error(`  - ${v.entryId}: missing ${missing.join(', ')}`);
      }
      if (violations.length > 20) {
        console.error(`  ... and ${violations.length - 20} more`);
      }
      process.exit(1);
    }
    console.log('\nSTRICT-CATALOG PASS: all eligible entries include SDK, Versus, Sound, and Juice.');
  }
}

const isMainModule =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  runCli(process.argv.slice(2));
}
