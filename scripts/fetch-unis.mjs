import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicImages = path.join(projectRoot, 'public', 'images');
const outputPath = path.join(projectRoot, 'tmp', 'unis.json');
const userAgent = 'AcademixUpdater/1.0 (https://academix.az; contact via https://academix.az)';
const wikiAz = 'https://az.wikipedia.org/w/api.php';
const allowedRasterMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
const logoCandidates = /logo|loqo|emblem|gerb|seal|coat|badge|mark|adpu|azmiu|bsu|adu|bma/i;
const excludedLogo = /flag_of_|commons-logo|wiki|icon|ambox|question_book|map|location|coat_of_arms_of_(?:azerbaijan|baku)/i;
const excludedBanner = /logo|emblem|gerb|seal|badge|coat_of_arms|portrait|map|flag|commons-logo|adpu|azmiu|\bbsu\b|\badu\b|\bbma\b|\.svg(?:$|\?)/i;
const trailingSections = /(?:^|\n)\s*(?:={1,6}\s*)?(?:İstinadlar|Xarici keçidlər|Həmçinin bax|Mənbə)(?:\s*={1,6})?\s*(?:\n|$)[\s\S]*$/i;

const requestedNames = process.argv.slice(2).map((value) => value.trim()).filter(Boolean);
if (requestedNames.length === 0) {
  console.error('Usage: node scripts/fetch-unis.mjs "University 1" "University 2" ...');
  process.exit(2);
}

function slugify(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function request(url, { timeoutMs = 15000 } = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetch(url, { headers: { 'User-Agent': userAgent, Accept: 'application/json,image/*,*/*' }, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if ((response.status === 429 || response.status === 503) && attempt === 0) {
      const retryAfter = Number(response.headers.get('retry-after'));
      await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000));
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${new URL(url).hostname}`);
    return response;
  }
  throw new Error('Retry limit reached');
}

async function api(base, params) {
  let url = new URL(base);
  for (const [key, value] of Object.entries(params)) if (value !== undefined) url.searchParams.set(key, value);
  const responses = [];
  while (url) {
    const response = await request(url);
    const body = await response.json();
    responses.push(body);
    const continuation = body.continue;
    if (!continuation) break;
    url = new URL(base);
    for (const [key, value] of Object.entries(params)) if (value !== undefined) url.searchParams.set(key, value);
    for (const [key, value] of Object.entries(continuation)) url.searchParams.set(key, value);
  }
  return responses;
}

function imageDimensions(buffer, mime) {
  const b = buffer;
  if (mime === 'image/png' && b.length >= 24 && b.toString('ascii', 1, 4) === 'PNG') {
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (mime === 'image/webp' && b.length >= 30 && b.toString('ascii', 0, 4) === 'RIFF') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') return { width: 1 + (((b[22] & 0x3f) << 8) | b[21]), height: 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)) };
  }
  if (mime === 'image/jpeg' && b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let index = 2;
    while (index + 9 < b.length) {
      if (b[index] !== 0xff) { index += 1; continue; }
      const marker = b[index + 1];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { height: b.readUInt16BE(index + 5), width: b.readUInt16BE(index + 7) };
      }
      if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { index += 2; continue; }
      const segmentLength = b.readUInt16BE(index + 2);
      if (segmentLength < 2) break;
      index += 2 + segmentLength;
    }
  }
  return undefined;
}

function validSvg(buffer) {
  const text = buffer.toString('utf8', 0, Math.min(buffer.length, 4096)).replace(/^\uFEFF/, '').trim();
  return /^<svg\b/i.test(text) || (/^<\?xml\b/i.test(text) && /<svg\b/i.test(text));
}

function extensionFor(mime, url) {
  if (mime === 'image/jpeg') return '.jpg';
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/svg+xml' || /\.svg(?:[?#]|$)/i.test(url)) return '.svg';
  return undefined;
}

function mimeFromUrl(url) {
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  return ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[ext];
}

function pagesFrom(responses) {
  return responses.flatMap((body) => Object.values(body.query?.pages ?? {}));
}

function langLink(page, code) {
  const link = page.langlinks?.find((item) => item.lang === code);
  return link?.title ?? link?.['*'];
}

async function resolveUnmatched(query) {
  const bodies = await api(wikiAz, { action: 'query', format: 'json', list: 'search', srsearch: query, srlimit: '5' });
  return bodies.flatMap((body) => body.query?.search ?? []).map((item) => item.title)[0];
}

async function getPageImages(language, title) {
  if (!title) return undefined;
  const base = language === 'az' ? wikiAz : `https://${language}.wikipedia.org/w/api.php`;
  const bodies = await api(base, { action: 'query', redirects: '1', format: 'json', prop: 'pageimages', piprop: 'original', titles: title });
  return pagesFrom(bodies)[0]?.original;
}

async function getFullExtract(language, title) {
  const base = language === 'az' ? wikiAz : `https://${language}.wikipedia.org/w/api.php`;
  const bodies = await api(base, { action: 'query', redirects: '1', format: 'json', prop: 'extracts', explaintext: '1', exsectionformat: 'plain', titles: title });
  const text = pagesFrom(bodies)[0]?.extract ?? '';
  return text.replace(trailingSections, '').trim().slice(0, 2500);
}

async function imageInfo(titles, base = 'https://commons.wikimedia.org/w/api.php') {
  if (!titles.length) return [];
  const normalizedTitles = base.includes('commons.wikimedia.org')
    ? titles.map((title) => title.replace(/^(?:Fayl|Şəkil):/i, 'File:').replace(/^(?!File:)/i, 'File:'))
    : titles;
  const bodies = await api(base, {
    action: 'query', redirects: '1', format: 'json', titles: normalizedTitles.join('|'), prop: 'imageinfo', iiprop: 'url|size|mime',
  });
  return pagesFrom(bodies).flatMap((page) => (page.imageinfo ?? []).map((info) => ({ title: page.title, ...info })));
}

async function commonsSearch(query) {
  const bodies = await api('https://commons.wikimedia.org/w/api.php', {
    action: 'query', format: 'json', list: 'search', srnamespace: '6', srlimit: '12', srsearch: query,
  });
  return bodies.flatMap((body) => body.query?.search ?? []).map((item) => item.title);
}

function assetCandidate(info, kind) {
  const title = info.title ?? '';
  const normalizedTitle = title.toLowerCase().replace(/[\s-]+/g, '_');
  const mime = info.mime?.toLowerCase();
  const ext = extensionFor(mime, info.url ?? title);
  if (!ext || Number(info.size) <= (kind === 'banner' ? 5000 : 1000)) return undefined;
  if (kind === 'banner') {
    if (!allowedRasterMime.has(mime) || excludedBanner.test(title)) return undefined;
    const width = Number(info.width) || 0;
    const height = Number(info.height) || 0;
    return { ...info, ext, width, height, preferred: width >= 800 && height > 0 && width / height >= 1.4 };
  }
  if (!(allowedRasterMime.has(mime) || mime === 'image/svg+xml')) return undefined;
  if (excludedLogo.test(title) || excludedLogo.test(normalizedTitle)) return undefined;
  if (ext === '.jpg' && (info.width ?? 0) / Math.max(1, info.height ?? 1) > 1.8) return undefined;
  return { ...info, ext, width: Number(info.width) || 0, height: Number(info.height) || 0 };
}

async function downloadVerified(candidate, entry, kind) {
  if (!candidate?.url) return undefined;
  const response = await request(candidate.url, { timeoutMs: 10000 });
  const mime = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const bytes = Buffer.from(await response.arrayBuffer());
  const ext = extensionFor(mime, candidate.url);
  if (!ext || bytes.length <= (kind === 'banner' ? 5000 : 1000)) return undefined;
  let dimensions;
  if (mime === 'image/svg+xml') {
    if (kind !== 'logo' || !validSvg(bytes)) return undefined;
    const svg = bytes.toString('utf8');
    const viewBox = svg.match(/\bviewBox=["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/i);
      dimensions = { width: Number(viewBox?.[1]) || candidate.width || 0, height: Number(viewBox?.[2]) || candidate.height || 0 };
  } else {
    if (!allowedRasterMime.has(mime)) return undefined;
    dimensions = imageDimensions(bytes, mime);
    if (!dimensions?.width || !dimensions?.height) return undefined;
  }
  const fileName = `${entry.slug}-${kind}${ext}`;
  await writeFile(path.join(publicImages, fileName), bytes);
  return { file: `public/images/${fileName}`, path: `/images/${fileName}`, width: dimensions.width, height: dimensions.height, mime };
}

const allTitles = requestedNames.join('|');
const firstBodies = await api(wikiAz, {
  action: 'query', redirects: '1', format: 'json', prop: 'extracts|pageimages|langlinks|images',
  exintro: '1', exlimit: 'max', explaintext: '1', exsectionformat: 'plain', piprop: 'original',
  lllimit: 'max', imlimit: 'max', titles: allTitles,
});
let firstPages = pagesFrom(firstBodies);
const resolvedTitlesByName = new Map();
const presentTitles = new Set(firstPages.filter((page) => page.missing === undefined).map((page) => page.title.normalize('NFC').toLocaleLowerCase('az')));
const unresolvedRequests = requestedNames.filter((name) => !presentTitles.has(name.normalize('NFC').toLocaleLowerCase('az')));
if (unresolvedRequests.length) {
  const resolved = await Promise.allSettled(unresolvedRequests.map(async (name) => ({ name, title: await resolveUnmatched(name) })));
  const unresolvedNames = resolved.flatMap((result) => result.status === 'fulfilled' && result.value.title ? [result.value] : []);
  if (unresolvedNames.length) {
    for (const item of unresolvedNames) resolvedTitlesByName.set(item.name, item.title);
    const fallbackBodies = await api(wikiAz, {
      action: 'query', redirects: '1', format: 'json', prop: 'extracts|pageimages|langlinks|images',
      exintro: '1', exlimit: 'max', explaintext: '1', exsectionformat: 'plain', piprop: 'original',
      lllimit: 'max', imlimit: 'max', titles: unresolvedNames.map((item) => item.title).join('|'),
    });
    firstPages = [...firstPages.filter((page) => page.missing === undefined), ...pagesFrom(fallbackBodies)];
  }
}

const canonicalNames = (await readFile(path.join(projectRoot, 'data', 'universities.txt'), 'utf8')).split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
const canonicalAliases = new Map([['baku academy of music', 'Baku Music Academy named after Uzeyir Hajibeyli']]);
const initialByName = new Map();
for (const page of firstPages) {
  const englishTitle = langLink(page, 'en') ?? page.title;
  const linkedName = canonicalAliases.get(englishTitle.toLocaleLowerCase('en'))
    ?? canonicalNames.find((name) => name.toLowerCase() === englishTitle.toLowerCase())
    ?? canonicalNames.find((name) => name.toLowerCase().startsWith(englishTitle.toLowerCase()) || englishTitle.toLowerCase().startsWith(name.toLowerCase()));
  const normalizedTitle = page.title.normalize('NFC').toLocaleLowerCase('az');
  const requested = requestedNames.find((name) => name.normalize('NFC').toLocaleLowerCase('az') === normalizedTitle)
    ?? requestedNames.find((name) => normalizedTitle.includes(name.normalize('NFC').toLocaleLowerCase('az')))
    ?? [...resolvedTitlesByName].find(([, title]) => title.toLocaleLowerCase('az') === page.title.toLocaleLowerCase('az'))?.[0];
  if (requested) initialByName.set(requested, { page, englishTitle: linkedName ?? englishTitle });
}

const entries = await Promise.all(requestedNames.map(async (name) => {
  const initial = initialByName.get(name);
  if (!initial) return { name, title: name, englishTitle: '', slug: slugify(name), wikiUrl: `https://az.wikipedia.org/wiki/${encodeURIComponent(name.replaceAll(' ', '_'))}`, extract: '', images: [], langlinks: [] };
  const { page, englishTitle } = initial;
  const intro = (page.extract ?? '').trim();
  const extract = intro.length >= 400 && /\b(?:19|20)\d{2}\b/.test(intro)
    ? intro.slice(0, 2500)
    : await getFullExtract('az', page.title).catch(() => intro);
  return {
    name, title: page.title, englishTitle, slug: slugify(englishTitle),
    wikiUrl: `https://az.wikipedia.org/wiki/${encodeURIComponent(page.title.replaceAll(' ', '_'))}`,
    extract, images: (page.images ?? []).map((image) => image.title), langlinks: page.langlinks ?? [],
    pageImage: page.original,
  };
}));

await mkdir(path.dirname(outputPath), { recursive: true });
await mkdir(publicImages, { recursive: true });

const outcomes = await Promise.allSettled(entries.map(async (entry) => {
  let bannerCandidate;
  if (entry.pageImage) {
    const info = { title: path.basename(new URL(entry.pageImage.source).pathname), url: entry.pageImage.source, mime: mimeFromUrl(entry.pageImage.source), size: 6000, width: entry.pageImage.width, height: entry.pageImage.height };
    bannerCandidate = assetCandidate(info, 'banner');
  }
  if (!bannerCandidate) {
    for (const language of ['en', 'ru']) {
      const title = entry.langlinks?.find((link) => link.lang === language)?.title;
      if (!title) continue;
      const original = await getPageImages(language, title).catch(() => undefined);
      if (!original?.source) continue;
      const info = { title: path.basename(new URL(original.source).pathname), url: original.source, mime: mimeFromUrl(original.source), size: 6000, width: original.width, height: original.height };
      bannerCandidate = assetCandidate(info, 'banner');
      if (bannerCandidate) break;
    }
  }
  if (!bannerCandidate) {
    const titles = await commonsSearch(`${entry.englishTitle || entry.title}`).catch(() => []);
    const infos = await imageInfo(titles).catch(() => []);
    const candidates = infos.map((info) => assetCandidate(info, 'banner')).filter(Boolean);
    bannerCandidate = candidates.find((candidate) => candidate.preferred) ?? candidates[0];
  }

  let logoTitles = entry.images.filter((title) => logoCandidates.test(title) && !excludedLogo.test(title));
  let logoBase = wikiAz;
  if (!logoTitles.length) {
    for (const language of ['en', 'ru']) {
      const title = entry.langlinks?.find((link) => link.lang === language)?.title;
      if (!title) continue;
      const base = `https://${language}.wikipedia.org/w/api.php`;
      const bodies = await api(base, { action: 'query', redirects: '1', format: 'json', prop: 'images', imlimit: 'max', titles: title }).catch(() => []);
      logoTitles = pagesFrom(bodies).flatMap((page) => page.images ?? []).map((image) => image.title).filter((title) => logoCandidates.test(title) && !excludedLogo.test(title));
      if (logoTitles.length) { logoBase = base; break; }
    }
  }
  if (logoTitles.length) {
    const infos = await imageInfo(logoTitles, logoBase).catch(() => []);
    const candidates = infos.map((info) => assetCandidate(info, 'logo')).filter(Boolean);
    const priority = (candidate) => candidate.ext === '.svg' ? 0 : candidate.ext === '.png' ? 1 : candidate.ext === '.webp' ? 2 : 3;
    entry.logoCandidate = candidates.sort((a, b) => priority(a) - priority(b))[0];
  }
  if (!entry.logoCandidate) {
    const titles = await commonsSearch(`${entry.englishTitle || entry.title} logo OR emblem`).catch(() => []);
    const infos = await imageInfo(titles).catch(() => []);
    const candidates = infos.map((info) => assetCandidate(info, 'logo')).filter(Boolean);
    const priority = (candidate) => candidate.ext === '.svg' ? 0 : candidate.ext === '.png' ? 1 : candidate.ext === '.webp' ? 2 : 3;
    entry.logoCandidate = candidates.sort((a, b) => priority(a) - priority(b))[0];
  }
  entry.bannerCandidate = bannerCandidate;
  return entry;
}));

const prepared = outcomes.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
const downloadJobs = prepared.flatMap((entry) => [
  { entry, kind: 'banner', candidate: entry.bannerCandidate },
  { entry, kind: 'logo', candidate: entry.logoCandidate },
]).filter((job) => job.candidate);
let nextJob = 0;
const worker = async () => {
  while (nextJob < downloadJobs.length) {
    const job = downloadJobs[nextJob++];
    try {
      job.entry[`${job.kind}Result`] = await downloadVerified(job.candidate, job.entry, job.kind);
    } catch (error) {
      job.entry[`${job.kind}Error`] = error instanceof Error ? error.message : String(error);
    }
  }
};
await Promise.allSettled(Array.from({ length: Math.min(3, downloadJobs.length) }, worker));

const output = entries.map((entry) => {
  const resolved = prepared.find((item) => item.name === entry.name) ?? entry;
  const banner = resolved.bannerResult;
  const logo = resolved.logoResult;
  return {
    name: entry.name,
    title: resolved.title,
    englishTitle: resolved.englishTitle,
    slug: resolved.slug,
    wikiUrl: resolved.wikiUrl,
    extract: resolved.extract,
    bannerFile: banner?.file ?? null,
    bannerPath: banner?.path ?? null,
    bannerWxH: banner ? `${banner.width}x${banner.height}` : null,
    bannerSourceTitle: resolved.bannerCandidate?.title ?? null,
    bannerStatus: banner ? 'OK' : 'MANUAL',
    logoFile: logo?.file ?? null,
    logoPath: logo?.path ?? null,
    logoWxH: logo ? `${logo.width}x${logo.height}` : null,
    logoSourceTitle: resolved.logoCandidate?.title ?? null,
    logoStatus: logo ? 'OK' : 'MANUAL',
  };
});
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`Fetched ${output.length} universities; results saved to ${path.relative(projectRoot, outputPath)}.`);
