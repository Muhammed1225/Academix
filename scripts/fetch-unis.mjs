import fs from 'node:fs/promises';
import path from 'node:path';

const [,, ...universityNames] = process.argv;
if (universityNames.length === 0) {
  console.error('Usage: node scripts/fetch-unis.mjs "University 1" "University 2"');
  process.exit(1);
}

const root = process.cwd();
const outputPath = path.join(root, 'tmp', 'unis.json');
const imageDir = path.join(root, 'public', 'images');
await fs.mkdir(path.join(root, 'tmp'), { recursive: true });
await fs.mkdir(imageDir, { recursive: true });

const slugOverrides = {
  'Azərbaycan Dövlət Pedaqoji Universiteti': 'azerbaijan-state-pedagogical-university',
  'Azərbaycan Memarlıq və İnşaat Universiteti': 'azerbaijan-university-of-architecture-and-construction',
  'Bakı Slavyan Universiteti': 'baku-slavic-university',
  'Azərbaycan Dillər Universiteti': 'azerbaijan-university-of-languages',
  'Üzeyir Hacıbəyli adına Bakı Musiqi Akademiyası': 'uzeyir-hajibeyov-baku-music-academy',
};

const ua = 'AcademixUpdater/1.0 (https://academix.az; fuadhaciyev2909@gmail.com)';
const wikiHosts = { az: 'az.wikipedia.org', en: 'en.wikipedia.org', ru: 'ru.wikipedia.org' };

async function api(host, params, retries = 1) {
  const url = new URL(`https://${host}/w/api.php`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(10000) });
  if ((response.status === 429 || response.status === 503) && retries > 0) {
    const retryAfter = response.headers.get('retry-after');
    await new Promise((resolve) => setTimeout(resolve, (Number(retryAfter) || 5) * 1000));
    return api(host, params, retries - 1);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function batchedLookup(names) {
  const params = {
    action: 'query',
    titles: names.join('|'),
    redirects: '1',
    format: 'json',
    prop: 'extracts|pageimages|langlinks|images',
    exintro: '1',
    exlimit: 'max',
    explaintext: '1',
    exsectionformat: 'plain',
    piprop: 'original',
    lllang: 'en|ru',
    imlimit: 'max',
  };
  const first = await api(wikiHosts.az, params);
  const entries = Object.values(first.query?.pages || {});
  const continued = first.continue;
  if (continued) {
    const nextParams = { ...params, ...continued };
    const second = await api(wikiHosts.az, nextParams);
    for (const page of Object.values(second.query?.pages || {})) {
      const index = entries.findIndex((entry) => entry.pageid === page.pageid);
      if (index >= 0) entries[index] = page;
      else entries.push(page);
    }
  }
  const normalized = new Map(entries.map((page) => [page.title, page]));
  const resolved = new Set(entries.filter((page) => !page.missing).map((page) => page.title));
  for (const name of names) {
    if ([...resolved].some((title) => title.toLowerCase() === name.toLowerCase())) continue;
    const search = await api(wikiHosts.az, { action: 'list', list: 'search', srsearch: name, srlimit: '3', format: 'json' });
    const hit = search.query?.search?.[0];
    if (hit) {
      const detail = await api(wikiHosts.az, { action: 'query', titles: hit.title, redirects: '1', format: 'json', prop: 'extracts|pageimages|langlinks|images', exintro: '1', exlimit: 'max', explaintext: '1', exsectionformat: 'plain', piprop: 'original', lllang: 'en|ru', imlimit: 'max' });
      const page = Object.values(detail.query?.pages || {})[0];
      if (page) normalized.set(name, page);
    }
  }
  return { entries: normalized };
}

function stripTrailingSections(text) {
  return text.split(/\n(?=(İstinadlar|Xarici keçidlər|Həmçinin bax|Mənbə)\s*$)/i)[0].trim().slice(0, 2500);
}

async function fullExtract(title) {
  const data = await api(wikiHosts.az, { action: 'query', titles: title, redirects: '1', format: 'json', prop: 'extracts', exlimit: 'max', explaintext: '1', exsectionformat: 'plain' });
  const page = Object.values(data.query?.pages || {})[0];
  return stripTrailingSections(page?.extract || '');
}

async function download(url, destination, retries = 1) {
  const response = await fetch(url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(10000) });
  if ((response.status === 429 || response.status === 503) && retries > 0) {
    const retryAfter = response.headers.get('retry-after');
    await new Promise((resolve) => setTimeout(resolve, (Number(retryAfter) || 5) * 1000));
    return download(url, destination, retries - 1);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(destination, data);
  return data;
}

async function imageInfo(titles, host = 'commons.wikimedia.org') {
  if (!titles.length) return [];
  const data = await api(host, {
    action: 'query',
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    format: 'json',
  });
  return Object.values(data.query?.pages || {}).filter((page) => page.imageinfo?.[0]);
}

async function commonsSearch(query, type = 'banner') {
  const data = await api('commons.wikimedia.org', {
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '20',
    gsrsearch: query,
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    format: 'json',
  });
  const pages = Object.values(data.query?.pages || {});
  return pages.map((page) => ({ title: page.title, ...page.imageinfo?.[0] })).filter((item) => {
    if (!item.url || !item.mime) return false;
    if (!/\.(jpe?g|png|webp|svg)$/i.test(item.url)) return false;
    if (type === 'banner' && (item.width && item.width < 800)) return false;
    if (type === 'banner' && /logo|loqo|emblem|gerb|seal|badge|commons-logo|wiki|icon|ambox|question_book|map|location/i.test(item.title)) return false;
    if (item.width * item.height === 0) return false;
    return true;
  });
}

function rasterExtension(mime, url) {
  if (mime?.includes('jpeg') || /\.jpe?g/i.test(url)) return 'jpg';
  if (mime?.includes('png') || /\.png/i.test(url)) return 'png';
  if (mime?.includes('webp') || /\.webp/i.test(url)) return 'webp';
  return null;
}

async function findBanner(name, slug, page) {
  const candidates = [];
  const titleMap = {
    'Azərbaycan Dövlət Pedaqoji Universiteti': { az: 'Azərbaycan Dövlət Pedaqoji Universiteti', en: 'Azerbaijan State Pedagogical University', ru: 'Азербайджанский государственный педагогический университет' },
    'Azərbaycan Memarlıq və İnşaat Universiteti': { az: 'Azərbaycan Memarlıq və İnşaat Universiteti', en: 'Azerbaijan University of Architecture and Construction', ru: 'Азербайджанский университет архитектуры и строительства' },
    'Bakı Slavyan Universiteti': { az: 'Bakı Slavyan Universiteti', en: 'Baku Slavic University', ru: 'Бакинский славянский университет' },
    'Azərbaycan Dillər Universiteti': { az: 'Azərbaycan Dillər Universiteti', en: 'Azerbaijan University of Languages', ru: 'Азербайджанский университет языков' },
    'Üzeyir Hacıbəyli adına Bakı Musiqi Akademiyası': { az: 'Bakı Musiqi Akademiyası', en: 'Baku Academy of Music', ru: 'Бакинская музыкальная академия' },
  };
  for (const lang of ['az', 'en', 'ru']) {
    const title = titleMap[name]?.[lang] || name;
    const source = lang === 'az' ? page : await api(wikiHosts[lang], { action: 'query', titles: title, redirects: '1', prop: 'pageimages', piprop: 'original', format: 'json' }).then((d) => Object.values(d.query?.pages || {})[0]).catch(() => null);
    const original = source?.original?.source;
    if (original) candidates.push(original);
  }
  const pageImageTitles = (page?.images || [])
    .map((item) => item.title)
    .filter((title) =>
      /kampus|building|bina|sign|mühazirə|universitet|university|bma|adu|az\.?miu/i.test(title)
      && !/logo|loqo|emblem|gerb|seal|badge|commons-logo|wiki|icon|ambox|question_book|map|location/i.test(title));
  if (pageImageTitles.length) {
    const infos = await imageInfo(pageImageTitles.map((title) => title.replace(/^(File|Fayl|Файл):/i, 'File:')));
    candidates.push(...infos.map((info) => info.imageinfo?.[0]?.url).filter(Boolean));
  }
  candidates.push(...(await commonsSearch(`${name} campus exterior building`, 'banner')).map((item) => item.url));

  for (const url of candidates) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(10000) });
      if (!res.ok) continue;
      const data = Buffer.from(await res.arrayBuffer());
      if (data.length <= 5000) continue;
      const mime = res.headers.get('content-type') || '';
      const ext = rasterExtension(mime, url);
      if (!ext) continue;
      const dimensions = await probeRasterDimensions(data, ext);
      if (!dimensions) continue;
      if (dimensions.width < 800) continue;
      if (/logo|emblem|seal|gerb|loqo|badge|icon/i.test(url)) continue;
      const destination = path.join(imageDir, `${slug}-banner.${ext}`);
      await fs.writeFile(destination, data);
      return { file: `/images/${slug}-banner.${ext}`, width: dimensions.width, height: dimensions.height, status: 'OK' };
    } catch {}
  }
  return { file: 'MANUAL', width: 0, height: 0, status: 'MANUAL' };
}

async function probeRasterDimensions(data, ext) {
  if (ext === 'jpg') {
    let i = 2;
    while (i + 9 < data.length) {
      if (data[i] !== 0xff) { i++; continue; }
      const marker = data[i + 1];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { height: data.readUInt16BE(i + 5), width: data.readUInt16BE(i + 7) };
      }
      i += 2 + data.readUInt16BE(i + 2);
    }
  }
  if (ext === 'png' && data.length >= 24) return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  if (ext === 'webp') {
    const width = 1 + (data[26] | (data[27] << 8) | ((data[28] & 0x3f) << 16));
    const height = 1 + (data[29] | (data[30] << 8) | ((data[31] & 0x3f) << 16));
    if (width && height) return { width, height };
  }
  return null;
}

async function findLogo(name, slug, page) {
  const titles = [];
  for (const lang of ['az', 'en', 'ru']) {
    let list = [];
    if (lang === 'az') list = page?.images?.map((item) => item.title) || [];
    else {
      const data = await api(wikiHosts[lang], { action: 'query', titles: name, redirects: '1', prop: 'images', imlimit: 'max', format: 'json' }).catch(() => null);
      list = Object.values(data?.query?.pages || {})[0]?.images?.map((item) => item.title) || [];
    }
    titles.push(...list);
  }
  const unique = [...new Set(titles)];
  const candidates = unique.filter((title) => {
    const lower = title.toLower?title.toLowerCase():title;
    return /logo|loqo|emblem|gerb|seal|coat|badge|mark|adpu|azmiu|bsu|adu|bma/i.test(lower)
      && !/flag_of_|commons-logo|wiki|icon|ambox|question_book|map|location|coat_of_arms_of_azerbaijan/i.test(lower);
  }).map((title) => `File:${title.replace(/^(File|Fayl|Файл):/i, '')}`);

  const infos = await imageInfo(candidates);
  for (const info of infos) {
    const ii = info.imageinfo?.[0];
    if (!ii?.url || !ii.mime) continue;
    const ext = ii.mime.includes('svg') ? 'svg' : rasterExtension(ii.mime, ii.url);
    if (!ext) continue;
    try {
      const data = await download(ii.url, path.join(imageDir, `${slug}-logo.${ext}`));
      if (data.length <= (ext === 'svg' ? 100 : 1000)) continue;
      if (/<!doctype html|<html/i.test(data.toString('utf8'))) continue;
      return { file: `/images/${slug}-logo.${ext}`, width: ii.width || 0, height: ii.height || 0, status: 'OK' };
    } catch {}
  }

  const search = await commonsSearch(`${name} logo OR emblem`, 'logo');
  for (const item of search) {
    const ext = item.mime?.includes('svg') ? 'svg' : rasterExtension(item.mime, item.url);
    if (!ext) continue;
    try {
      const data = await download(item.url, path.join(imageDir, `${slug}-logo.${ext}`));
      if (data.length <= (ext === 'svg' ? 100 : 1000)) continue;
      if (/<!doctype html|<html/i.test(data.toString('utf8'))) continue;
      return { file: `/images/${slug}-logo.${ext}`, width: item.width || 0, height: item.height || 0, status: 'OK' };
    } catch {}
  }
  return { file: 'MANUAL', width: 0, height: 0, status: 'MANUAL' };
}

async function processUniversity(name, lookup) {
  let page = lookup.entries.get(name);
  if (!page) {
    const exact = await api(wikiHosts.az, { action: 'query', titles: name, redirects: '1', format: 'json', prop: 'extracts|pageimages|langlinks|images', exintro: '1', exlimit: 'max', explaintext: '1', exsectionformat: 'plain', piprop: 'original', lllang: 'en|ru', imlimit: 'max' }).catch(() => null);
    page = Object.values(exact?.query?.pages || {})[0];
  }
  const slug = slugOverrides[name] || name.toLowerNormalize?.('NFKC').toLowerCase() || name.toLowerCase();
  let bio = page?.extract || '';
  if (bio.length < 400 && page?.title) bio = await fullExtract(page.title).catch(() => bio);
  bio = stripTrailingSections(bio);
  const [banner, logo] = await Promise.all([findBanner(name, slug, page), findLogo(name, slug, page)]);
  return {
    slug,
    name,
    wikiUrl: page?.fullurl || `https://${wikiHosts.az}/wiki/${encodeURIComponent(page?.title || name)}`,
    bannerFile: banner.file,
    bannerWxH: banner.status === 'OK' ? `${banner.width}x${banner.height}` : '0x0',
    bannerStatus: banner.status,
    logoFile: logo.file,
    logoWxH: logo.status === 'OK' ? `${logo.width}x${logo.height}` : '0x0',
    logoStatus: logo.status,
    bio,
  };
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = index++;
      results[current] = await Promise.resolve(mapper(items[current]));
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

const lookup = await batchedLookup(universityNames);
const entries = await mapWithConcurrency(universityNames, 3, (name) => processUniversity(name, lookup).catch((error) => ({
  slug: slugOverrides[name],
  name,
  wikiUrl: '',
  bannerFile: 'MANUAL',
  bannerWxH: '0x0',
  bannerStatus: 'MANUAL',
  logoFile: 'MANUAL',
  logoWxH: '0x0',
  logoStatus: 'MANUAL',
  bio: '',
  error: error.message,
})));
await fs.writeFile(outputPath, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');
