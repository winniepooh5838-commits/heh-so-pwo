const ANIKOTO = 'https://anikototv.to';
const MEGAPLAY = 'https://megaplay.buzz';
const VIDWISH = 'https://vidwish.live';
const ANIZIP = 'https://api.ani.zip/mappings';
const JIKAN = 'https://api.jikan.moe/v4';
const SPOOF_REF = 'https://hianimes.re/';
const UA =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

type JsonValue = any;

function sleep(ms: number) {
	return new Promise((r) => setTimeout(r, ms));
}

async function getJSON(url: string, headers: Record<string, string> = {}, retries = 3): Promise<JsonValue> {
	for (let attempt = 0; attempt <= retries; attempt++) {
		const res = await fetch(url, {
			headers: { 'User-Agent': UA, Accept: 'application/json, */*', ...headers }
		});
		if (res.status === 429) {
			const retryAfter = parseInt(res.headers.get('Retry-After') ?? '1', 10) || 1;
			if (attempt < retries) {
				await sleep(retryAfter * 1000 + attempt * 400);
				continue;
			}
		}
		if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
		return await res.json();
	}
	throw new Error(`HTTP 429 fetching ${url}`);
}

async function getText(url: string, headers: Record<string, string> = {}): Promise<string> {
	const res = await fetch(url, {
		headers: { 'User-Agent': UA, Accept: 'text/html,*/*', ...headers }
	});
	if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
	return await res.text();
}

function extractEpisodes(html: string) {
	const episodes: Array<{
		id: string;
		num: number;
		slug: string;
		mal: string;
		timestamp: string;
		hasSub: boolean;
		hasDub: boolean;
		ids: string;
	}> = [];
	const re = /<a\s[^>]*data-id="[^"]*"[^>]*>/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(html)) !== null) {
		const tag = m[0];
		const g = (a: string) => {
			const x = tag.match(new RegExp(`data-${a}="([^"]*)"`, 'i'));
			return x ? x[1] : '';
		};
		const id = g('id');
		const num = g('num');
		if (!id || !num) continue;
		episodes.push({
			id,
			num: parseInt(num, 10),
			slug: g('slug'),
			mal: g('mal'),
			timestamp: g('timestamp'),
			hasSub: g('sub') === '1',
			hasDub: g('dub') === '1',
			ids: g('ids')
		});
	}
	return episodes;
}

function normalize(s: string) {
	return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function scoreCandidate(c: any, jikan: any) {
	let score = 0;
	const normEn = normalize(jikan?.title_english ?? jikan?.title ?? '');
	const normJp = normalize(jikan?.title_japanese ?? '');
	const normRom = normalize(jikan?.title ?? '');
	const cEn = normalize(c.titleEn || '');
	const cJp = normalize(c.titleJp || '');
	if (normEn && cEn === normEn) score += 50;
	else if (normRom && cEn === normRom) score += 45;
	else if (normEn && cEn.startsWith(normEn)) score += 15;
	if (normJp && cJp === normJp) score += 40;
	else if (normRom && cJp === normRom) score += 35;
	const jikanType = jikan?.type ?? '';
	if (c.type && jikanType) {
		if (String(c.type).toLowerCase() === String(jikanType).toLowerCase()) score += 20;
		else score -= 30;
	}
	const jikanYear = jikan?.year ?? (jikan?.aired?.from ? new Date(jikan.aired.from).getFullYear() : null);
	if (c.year && jikanYear) {
		if (parseInt(c.year, 10) === jikanYear) score += 20;
		else score -= 15;
	}
	return score;
}

function extractSearchCandidates(html: string) {
	const results: Array<{ slug: string; titleEn: string; titleJp: string; year: string; type: string }> = [];
	const re = /<a class="item" href="https:\/\/anikototv\.to\/watch\/([^"]+)"([\s\S]*?)<\/a>/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(html)) !== null) {
		const block = m[2];
		const enM = block.match(/class="name d-title"[^>]*>([^<]*)</);
		const jpM = block.match(/data-jp="([^"]*)"/);
		const yearM = block.match(/<span class="dot">(\d{4})<\/span>/);
		const typeM = block.match(/<span class="dot">(TV|Movie|OVA|ONA|Special)<\/span>/);
		results.push({
			slug: m[1],
			titleEn: enM ? enM[1].trim() : '',
			titleJp: jpM ? jpM[1].trim() : '',
			year: yearM ? yearM[1] : '',
			type: typeM ? typeM[1] : ''
		});
	}
	return results;
}

async function searchAnikoto(keyword: string) {
	const data = await getJSON(`${ANIKOTO}/ajax/anime/search?keyword=${encodeURIComponent(keyword)}`, {
		'X-Requested-With': 'XMLHttpRequest',
		Referer: `${ANIKOTO}/`
	});
	const results = extractSearchCandidates(data?.result?.html ?? '');
	const html = await getText(`${ANIKOTO}/filter?keyword=${encodeURIComponent(keyword)}`, {
		Referer: `${ANIKOTO}/`
	}).catch(() => '');
	for (const m of html.matchAll(/<a class="name d-title" href="https:\/\/anikototv\.to\/watch\/([^"/]+)(?:\/ep-\d+)?" data-jp="([^"]*)">([\s\S]*?)<\/a>/g)) {
		results.push({
			slug: m[1],
			titleEn: m[3].replace(/<[^>]*>/g, '').trim(),
			titleJp: m[2].trim(),
			year: '',
			type: ''
		});
	}
	const seen = new Set<string>();
	return results.filter((r) => {
		if (seen.has(r.slug)) return false;
		seen.add(r.slug);
		return true;
	});
}

async function findAnikotoShow(enTitle: string, jikanData: any) {
	const jpTitle = jikanData?.data?.title_japanese ?? '';
	const romTitle = jikanData?.data?.title ?? '';
	const keywords = [...new Set([enTitle, romTitle, jpTitle].filter(Boolean))];
	const searches = await Promise.all(keywords.map((k) => searchAnikoto(k).catch(() => [])));
	const seen = new Set<string>();
	const candidates = searches.flat().filter((c) => {
		if (seen.has(c.slug)) return false;
		seen.add(c.slug);
		return true;
	});
	if (!candidates.length) throw new Error(`Anime not found on Anikoto: "${enTitle}"`);
	let chosenSlug = candidates[0].slug;
	if (jikanData?.data) {
		const scored = candidates
			.map((c) => ({ ...c, score: scoreCandidate(c, jikanData.data) }))
			.sort((a, b) => b.score - a.score);
		chosenSlug = scored[0].slug;
	}
	const pageHtml = await getText(`${ANIKOTO}/watch/${chosenSlug}`, { Referer: `${ANIKOTO}/` });
	const idM = pageHtml.match(/data-id="(\d+)"/);
	if (!idM) throw new Error(`Could not find Anikoto show ID for slug: ${chosenSlug}`);
	return { slug: chosenSlug, showId: idM[1] };
}

function mapTrack(t: any, source: string) {
	const langMap: Record<string, string> = {
		en: 'en', english: 'en', ja: 'ja', japanese: 'ja', fr: 'fr', french: 'fr',
		de: 'de', german: 'de', es: 'es', spanish: 'es', pt: 'pt', portuguese: 'pt'
	};
	const label = (t?.label ?? '').toLowerCase();
	return {
		file: t?.file,
		label: t?.label ?? '',
		kind: t?.kind ?? 'captions',
		default: t?.default ?? false,
		language: langMap[label] ?? 'und',
		format: 'vtt',
		encoding: 'utf-8',
		source
	};
}

function skipRange(value: any) {
	if (Array.isArray(value)) return { start: Number(value[0]) || 0, end: Number(value[1]) || 0 };
	if (value && typeof value === 'object') return value;
	return null;
}

async function extractEmbedSource(embedUrl: string, referer: string) {
	try {
		const page = await getText(embedUrl, { Referer: referer || SPOOF_REF, 'Accept-Language': 'en-US,en;q=0.9' });
		const m = page.match(/data-id="([^"]*)"/);
		if (!m?.[1]) return null;
		const fileId = m[1];
		const origin = new URL(embedUrl).origin;
		const data = await getJSON(`${origin}/stream/getSources?id=${fileId}&id=${fileId}`, {
			Referer: `${origin}/`,
			'X-Requested-With': 'XMLHttpRequest'
		});
		return { fileId, data };
	} catch {
		return null;
	}
}

function extractServerItems(html: string, audio: 'sub' | 'dub') {
	const items: Array<{ linkId: string; name: string }> = [];
	const typeRe = /<div class="type" data-type="(sub|dub)">([\s\S]*?)<\/ul>\s*<\/div>/g;
	let typeM: RegExpExecArray | null;
	while ((typeM = typeRe.exec(html)) !== null) {
		if (typeM[1] !== audio) continue;
		for (const li of typeM[2].matchAll(/<li\s+([^>]*data-link-id[^>]*)>([\s\S]*?)<\/li>/g)) {
			const linkId = li[1].match(/data-link-id="([^"]+)"/)?.[1];
			const name = li[2].replace(/<[^>]+>/g, '').trim();
			if (linkId) items.push({ linkId, name });
		}
	}
	return items;
}

async function getAnikotoEpisode(anilistId: number, epNum: number) {
	const anizip = await getJSON(`${ANIZIP}?anilist_id=${anilistId}`);
	const enTitle = anizip?.titles?.en ?? Object.values(anizip?.titles ?? {})[0] ?? '';
	const malId = anizip?.mappings?.mal_id;
	const jikanShow = malId ? await getJSON(`${JIKAN}/anime/${malId}`).catch(() => null) : null;
	const { showId, slug } = await findAnikotoShow(String(enTitle), jikanShow);
	const listData = await getJSON(`${ANIKOTO}/ajax/episode/list/${showId}`, {
		'X-Requested-With': 'XMLHttpRequest',
		Referer: `${ANIKOTO}/watch/${slug}`
	});
	const eps = extractEpisodes(listData?.result ?? '');
	return { episode: eps.find((e) => e.num === epNum) ?? null, anizip, jikanShow, showId, slug };
}

async function extractRawAnikotoStreams(anilistId: number, audio: 'sub' | 'dub', epNum: number) {
	const { episode: ep } = await getAnikotoEpisode(anilistId, epNum);
	if (!ep?.ids) return { streams: [] as any[], subtitles: [] as any[], intro: null as any, outro: null as any };
	const serverData = await getJSON(`${ANIKOTO}/ajax/server/list?servers=${encodeURIComponent(ep.ids)}`, {
		'X-Requested-With': 'XMLHttpRequest',
		Referer: `${ANIKOTO}/`
	});
	const items = extractServerItems(serverData?.result ?? '', audio);
	const streams: any[] = [];
	const subtitles: any[] = [];
	let intro: any = null;
	let outro: any = null;
	const seen = new Set<string>();
	for (const item of items) {
		const resolved = await getJSON(`${ANIKOTO}/ajax/server?get=${encodeURIComponent(item.linkId)}`, {
			'X-Requested-With': 'XMLHttpRequest',
			Referer: `${ANIKOTO}/`
		}).catch(() => null);
		const embedUrl = resolved?.result?.url;
		if (!embedUrl || seen.has(embedUrl)) continue;
		seen.add(embedUrl);
		const origin = new URL(embedUrl).origin;
		const extracted = await extractEmbedSource(embedUrl, SPOOF_REF);
		if (extracted?.data?.sources?.file) {
			streams.push({ url: extracted.data.sources.file, type: 'hls', referer: `${origin}/`, server: item.name, priority: 5, default: streams.length === 0 });
			for (const t of extracted.data.tracks ?? []) subtitles.push(mapTrack(t, item.name));
			intro ??= extracted.data.intro ?? skipRange(resolved?.result?.skip_data?.intro) ?? null;
			outro ??= extracted.data.outro ?? skipRange(resolved?.result?.skip_data?.outro) ?? null;
		}
		streams.push({ url: embedUrl, type: 'embed', referer: `${origin}/`, server: `${item.name}-embed`, priority: 4 });
	}
	return { streams, subtitles, intro, outro };
}

export interface AnikotoEpisode {
	number: number;
	title: string;
	titleJapanese?: string | null;
	image?: string | null;
	airDate?: string | null;
	duration?: number | null;
	filler?: boolean;
	recap?: boolean;
	description?: string | null;
	hasSub: boolean;
	hasDub: boolean;
}

export interface AnikotoStream {
	url: string;
	type: 'hls' | 'embed';
	referer: string;
	server: string;
	priority: number;
	default?: boolean;
}

export async function getAnikotoEpisodes(anilistId: number): Promise<{ episodes: AnikotoEpisode[]; title: string; malId: number | null }> {
	const anizip = await getJSON(`${ANIZIP}?anilist_id=${anilistId}`);
	const malId = anizip?.mappings?.mal_id ?? null;
	const enTitle = anizip?.titles?.en ?? Object.values(anizip?.titles ?? {})[0] ?? '';
	const jikanShow = malId ? await getJSON(`${JIKAN}/anime/${malId}`).catch(() => null) : null;

	const mediaCtx = jikanShow?.data
		? {
				data: {
					title: jikanShow.data.title,
					title_english: jikanShow.data.title_english,
					title_japanese: jikanShow.data.title_japanese,
					year: jikanShow.data.year ?? (jikanShow.data.aired?.from ? new Date(jikanShow.data.aired.from).getFullYear() : null),
					type: jikanShow.data.type
				}
			}
		: null;

	let allEps: any[] = [];
	if (malId) {
		try {
			const first = await getJSON(`${JIKAN}/anime/${malId}/episodes?page=1`);
			const lastPage = first?.pagination?.last_visible_page ?? 1;
			allEps = [...(first?.data ?? [])];
			const maxPages = Math.min(lastPage, 5); // cap for speed
			for (let page = 2; page <= maxPages; page++) {
				await sleep(350);
				const data = await getJSON(`${JIKAN}/anime/${malId}/episodes?page=${page}`).catch(() => null);
				if (data?.data) allEps = allEps.concat(data.data);
			}
		} catch {
			allEps = [];
		}
	}

	let anikotoEpMap = new Map<number, { hasSub: boolean; hasDub: boolean }>();
	try {
		const { showId, slug } = await findAnikotoShow(String(enTitle), mediaCtx);
		const listData = await getJSON(`${ANIKOTO}/ajax/episode/list/${showId}`, {
			'X-Requested-With': 'XMLHttpRequest',
			Referer: `${ANIKOTO}/watch/${slug}`
		});
		extractEpisodes(listData?.result ?? '').forEach((e) => anikotoEpMap.set(e.num, { hasSub: e.hasSub, hasDub: e.hasDub }));
	} catch {
		anikotoEpMap = new Map();
	}

	const hasSubFallback = anikotoEpMap.size === 0;
	const hasDubFallback = anikotoEpMap.size === 0;
	const episodes: AnikotoEpisode[] = [];

	if (allEps.length > 0) {
		for (const ep of allEps) {
			const epNum = Number(ep.mal_id ?? ep.episode ?? 0);
			if (!epNum) continue;
			const meta = anizip?.episodes?.[String(epNum)] ?? {};
			const avail = anikotoEpMap.get(epNum);
			episodes.push({
				number: epNum,
				title: ep.title ?? meta?.title?.en ?? `Episode ${epNum}`,
				titleJapanese: ep.title_japanese ?? null,
				duration: meta?.runtime ? meta.runtime * 60 : null,
				filler: ep.filler ?? false,
				recap: ep.recap ?? false,
				description: meta?.overview ?? null,
				image: meta?.image ?? null,
				airDate: ep.aired ?? meta?.airDate ?? null,
				hasSub: hasSubFallback ? true : (avail?.hasSub ?? false),
				hasDub: hasDubFallback ? true : (avail?.hasDub ?? false)
			});
		}
	} else {
		const anizipEps = anizip?.episodes ? Object.entries(anizip.episodes) : [];
		for (const [epKey, metaAny] of anizipEps) {
			const epNum = parseInt(epKey, 10);
			if (!Number.isFinite(epNum)) continue;
			const meta = metaAny as any;
			const avail = anikotoEpMap.get(epNum);
			episodes.push({
				number: epNum,
				title: meta?.title?.en ?? meta?.title?.['x-jat'] ?? `Episode ${epNum}`,
				duration: meta?.runtime ? meta.runtime * 60 : null,
				filler: meta?.isFiller ?? meta?.filler ?? false,
				description: meta?.overview ?? null,
				image: meta?.image ?? null,
				airDate: meta?.airDate ?? null,
				hasSub: hasSubFallback ? true : (avail?.hasSub ?? false),
				hasDub: hasDubFallback ? true : (avail?.hasDub ?? false)
			});
		}
	}

	episodes.sort((a, b) => a.number - b.number);
	return { episodes, title: String(enTitle || ''), malId: malId ? Number(malId) : null };
}

export async function getAnikotoStreams(anilistId: number, epNum: number, audio: 'sub' | 'dub' = 'sub') {
	if (audio !== 'sub' && audio !== 'dub') throw new Error("audio must be 'sub' or 'dub'");

	let embedUrl = `${MEGAPLAY}/stream/ani/${anilistId}/${epNum}/${audio}`;
	let megaHtml = await getText(embedUrl, { Referer: SPOOF_REF, 'Accept-Language': 'en-US,en;q=0.9' });
	const frameSrc = megaHtml.match(/<iframe\b[^>]*src="([^"]+)"/i)?.[1];
	if (!megaHtml.match(/data-id="([^"]*)"/) && frameSrc) {
		embedUrl = frameSrc.startsWith('http') ? frameSrc : `${MEGAPLAY}${frameSrc}`;
		megaHtml = await getText(embedUrl, { Referer: SPOOF_REF, 'Accept-Language': 'en-US,en;q=0.9' });
	}

	const attr = (name: string) => {
		const m = megaHtml.match(new RegExp(`data-${name}="([^"]*)"`, 'i'));
		return m ? m[1] : null;
	};
	const fileId = attr('id');

	if (!fileId) {
		const raw = await extractRawAnikotoStreams(anilistId, audio, epNum);
		return {
			streams: raw.streams as AnikotoStream[],
			subtitles: raw.subtitles,
			intro: raw.intro ?? { start: 0, end: 0 },
			outro: raw.outro ?? { start: 0, end: 0 },
			provider: 'megaplay+vidwish'
		};
	}

	const realId = attr('realid');
	const [megaSources, vidwishResult] = await Promise.allSettled([
		getJSON(`${MEGAPLAY}/stream/getSources?id=${fileId}&id=${fileId}`, {
			Referer: `${MEGAPLAY}/`,
			'X-Requested-With': 'XMLHttpRequest'
		}),
		realId ? extractEmbedSource(`${VIDWISH}/stream/s-2/${realId}/${audio}`, SPOOF_REF) : Promise.resolve(null)
	]);

	const mega = megaSources.status === 'fulfilled' ? megaSources.value : null;
	const vidwish = vidwishResult.status === 'fulfilled' ? (vidwishResult.value as any) : null;

	const streams: AnikotoStream[] = [];
	if (mega?.sources?.file) {
		streams.push({ url: mega.sources.file, type: 'hls', referer: `${MEGAPLAY}/`, server: 'Megaplay', priority: 5, default: true });
	}
	if (vidwish?.data?.sources?.file) {
		streams.push({ url: vidwish.data.sources.file, type: 'hls', referer: `${VIDWISH}/`, server: 'VidWish', priority: 4 });
	}
	// keep embeds as fallback metadata (not playable in our native hls player)
	streams.push({ url: embedUrl, type: 'embed', referer: `${MEGAPLAY}/`, server: 'Megaplay-embed', priority: 2 });

	const subtitles = [
		...(mega?.tracks ?? []).map((t: any) => mapTrack(t, 'Megaplay')),
		...(vidwish?.data?.tracks ?? []).map((t: any) => mapTrack(t, 'VidWish'))
	];

	return {
		streams,
		subtitles,
		intro: mega?.intro ?? vidwish?.data?.intro ?? { start: 0, end: 0 },
		outro: mega?.outro ?? vidwish?.data?.outro ?? { start: 0, end: 0 },
		provider: 'megaplay+vidwish'
	};
}
