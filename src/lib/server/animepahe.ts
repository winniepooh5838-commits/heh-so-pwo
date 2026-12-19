const ANIMEPAHE_BASE = 'https://animepahe.pw';

const BROWSER_UA =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function baseHeaders(referer = `${ANIMEPAHE_BASE}/`): Record<string, string> {
	return {
		'User-Agent': BROWSER_UA,
		Accept: 'application/json, text/plain, */*',
		'Accept-Language': 'en-US,en;q=0.9',
		Referer: referer,
		Origin: ANIMEPAHE_BASE,
		Cookie: '__ddg1=;__ddg2_='
	};
}

async function fetchText(url: string, referer?: string): Promise<string> {
	const res = await fetch(url, {
		headers: baseHeaders(referer),
		redirect: 'follow'
	});
	if (!res.ok) {
		throw new Error(`Upstream ${res.status} for ${url}`);
	}
	return await res.text();
}

async function fetchJson<T>(url: string, referer?: string): Promise<T> {
	const res = await fetch(url, {
		headers: baseHeaders(referer),
		redirect: 'follow'
	});
	if (!res.ok) {
		throw new Error(`Upstream ${res.status} for ${url}`);
	}
	return (await res.json()) as T;
}

export function normalizeTitle(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.replace(/\b(tv|movie|ova|ona|special|season|part)\b/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function titleScore(candidate: string, ...targets: string[]): number {
	const c = normalizeTitle(candidate);
	if (!c) return 0;
	let best = 0;
	for (const target of targets) {
		const t = normalizeTitle(target);
		if (!t) continue;
		if (c === t) best = Math.max(best, 100);
		else if (c.startsWith(t) || t.startsWith(c)) best = Math.max(best, 88);
		else if (c.includes(t) || t.includes(c)) best = Math.max(best, 74);
		else {
			const cTokens = new Set(c.split(' ').filter(Boolean));
			const tTokens = new Set(t.split(' ').filter(Boolean));
			let overlap = 0;
			for (const tok of cTokens) if (tTokens.has(tok)) overlap++;
			const ratio = overlap / Math.max(cTokens.size, tTokens.size, 1);
			best = Math.max(best, Math.round(ratio * 70));
		}
	}
	return best;
}

export interface PaheSearchItem {
	id: number;
	title: string;
	type?: string;
	episodes?: number;
	year?: number;
	poster?: string | null;
	session: string;
}

export interface PaheReleaseItem {
	id?: number;
	episode: number;
	title?: string;
	snapshot?: string | null;
	session: string;
	filler?: number;
	duration?: string;
}

export interface PaheSourceItem {
	url: string;
	quality: string;
	audio?: string;
	fansub?: string;
}

export async function searchAnimePahe(query: string): Promise<PaheSearchItem[]> {
	const q = query.trim();
	if (!q) return [];
	const url = `${ANIMEPAHE_BASE}/api?m=search&q=${encodeURIComponent(q)}`;
	const data = await fetchJson<{ data?: Array<Record<string, unknown>> }>(url);
	return (data.data ?? []).map((item) => ({
		id: Number(item.id),
		title: String(item.title ?? ''),
		type: item.type ? String(item.type) : undefined,
		episodes: item.episodes != null ? Number(item.episodes) : undefined,
		year: item.year != null ? Number(item.year) : undefined,
		poster: item.poster ? String(item.poster) : null,
		session: String(item.session ?? '')
	})).filter((item) => item.session && item.title);
}

export async function getAnimePaheEpisodes(animeSession: string): Promise<PaheReleaseItem[]> {
	const session = animeSession.trim();
	if (!session) return [];

	// The release API expects the internal numeric/id form. Resolve it from the anime page meta.
	const pageHtml = await fetchText(`${ANIMEPAHE_BASE}/anime/${session}`, `${ANIMEPAHE_BASE}/`);
	const idMatch =
		pageHtml.match(/<meta[^>]+property=["']og:url["'][^>]+content=["'][^"']*\/anime\/([^"']+)["']/i) ||
		pageHtml.match(/\/anime\/([a-f0-9-]{8,})/i) ||
		pageHtml.match(/let\s+id\s*=\s*["']?(\d+)["']?/i) ||
		pageHtml.match(/data-id=["'](\d+)["']/i);

	// Prefer the numeric id if present, else try the session from URL/meta.
	let releaseId = session;
	const numeric = pageHtml.match(/&id=(\d+)/) || pageHtml.match(/"id"\s*:\s*(\d+)/);
	if (numeric) releaseId = numeric[1];
	else if (idMatch && /^\d+$/.test(idMatch[1])) releaseId = idMatch[1];

	const firstUrl = `${ANIMEPAHE_BASE}/api?m=release&id=${encodeURIComponent(releaseId)}&sort=episode_asc&page=1`;
	let first: { data?: PaheReleaseItem[]; last_page?: number };
	try {
		first = await fetchJson(firstUrl, `${ANIMEPAHE_BASE}/anime/${session}`);
	} catch {
		// Fallback: some deployments use session in release id
		first = await fetchJson(
			`${ANIMEPAHE_BASE}/api?m=release&id=${encodeURIComponent(session)}&sort=episode_asc&page=1`,
			`${ANIMEPAHE_BASE}/anime/${session}`
		);
	}

	const episodes: PaheReleaseItem[] = [...(first.data ?? [])];
	const lastPage = Number(first.last_page ?? 1);
	if (lastPage > 1) {
		const maxPages = Math.min(lastPage, 30); // safety cap
		const pagePromises: Promise<PaheReleaseItem[]>[] = [];
		for (let p = 2; p <= maxPages; p++) {
			pagePromises.push(
				fetchJson<{ data?: PaheReleaseItem[] }>(
					`${ANIMEPAHE_BASE}/api?m=release&id=${encodeURIComponent(releaseId)}&sort=episode_asc&page=${p}`,
					`${ANIMEPAHE_BASE}/anime/${session}`
				).then((d) => d.data ?? []).catch(() => [])
			);
		}
		const pages = await Promise.all(pagePromises);
		for (const page of pages) episodes.push(...page);
	}

	return episodes
		.filter((ep) => ep && ep.session)
		.map((ep) => ({
			id: ep.id != null ? Number(ep.id) : undefined,
			episode: Number(ep.episode),
			title: ep.title ? String(ep.title) : undefined,
			snapshot: ep.snapshot ? String(ep.snapshot) : null,
			session: String(ep.session),
			filler: ep.filler != null ? Number(ep.filler) : undefined,
			duration: ep.duration ? String(ep.duration) : undefined
		}))
		.sort((a, b) => a.episode - b.episode);
}

export async function getAnimePaheSources(
	animeSession: string,
	episodeSession: string
): Promise<PaheSourceItem[]> {
	const url = `${ANIMEPAHE_BASE}/play/${encodeURIComponent(animeSession)}/${encodeURIComponent(episodeSession)}`;
	const html = await fetchText(url, `${ANIMEPAHE_BASE}/`);
	const sources: PaheSourceItem[] = [];

	// Parse buttons like: <button ... data-src="https://kwik.cx/e/..." data-fansub="..." data-resolution="1080" data-audio="jpn">
	const buttonRe =
		/<button[^>]+data-src=["']([^"']+)["'][^>]*>/gi;
	let m: RegExpExecArray | null;
	while ((m = buttonRe.exec(html))) {
		const tag = m[0];
		const src = m[1];
		const fansub = tag.match(/data-fansub=["']([^"']*)["']/i)?.[1];
		const qualityRaw = tag.match(/data-resolution=["']([^"']*)["']/i)?.[1];
		const audio = tag.match(/data-audio=["']([^"']*)["']/i)?.[1];
		const quality = qualityRaw ? (qualityRaw.endsWith('p') ? qualityRaw : `${qualityRaw}p`) : 'unknown';
		sources.push({ url: src, quality, fansub: fansub || undefined, audio: audio || undefined });
	}

	// Fallback: older markup / links
	if (sources.length === 0) {
		const kwikRe = /https?:\/\/(?:kwik\.[^"'\/\s]+)\/e\/[A-Za-z0-9]+/g;
		const seen = new Set<string>();
		let km: RegExpExecArray | null;
		while ((km = kwikRe.exec(html))) {
			if (seen.has(km[0])) continue;
			seen.add(km[0]);
			sources.push({ url: km[0], quality: 'unknown' });
		}
	}

	return sources;
}

function unpackDeanEdwards(p: string, a: number, c: number, k: string[], e: unknown, d: unknown): string {
	// Standard Dean Edwards unpacker (P.A.C.K.E.R.)
	void e;
	void d;
	const base = (n: number): string => {
		return (n < a ? '' : base(Math.floor(n / a))) + ((n = n % a) > 35 ? String.fromCharCode(n + 29) : n.toString(36));
	};
	while (c--) {
		if (k[c]) p = p.replace(new RegExp('\\b' + base(c) + '\\b', 'g'), k[c]);
	}
	return p;
}

function tryUnpackPackedScript(script: string): string | null {
	// matches eval(function(p,a,c,k,e,d){...}('...',radix,count,'keywords'.split('|'),0,{}))
	const m = script.match(
		/eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\}\((['"])([\s\S]*?)\1\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(['"])([\s\S]*?)\5\.split\('\|'\)/ 
	);
	if (!m) return null;
	try {
		const payload = m[2];
		const radix = Number(m[3]);
		const count = Number(m[4]);
		const keywords = m[6].split('|');
		return unpackDeanEdwards(payload, radix, count, keywords, 0, {});
	} catch {
		return null;
	}
}

export async function resolveKwikToM3u8(kwikUrl: string): Promise<string | null> {
	const referer = `${ANIMEPAHE_BASE}/`;
	const html = await fetchText(kwikUrl, referer);

	// Try direct m3u8 in HTML first
	const direct = html.match(/https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*/i);
	if (direct) return direct[0].replace(/\\\//g, '/');

	// Find packed script(s)
	const scriptRe = /<script[^>]*>([\s\S]*?)<\/script>/gi;
	let sm: RegExpExecArray | null;
	const unpackedCandidates: string[] = [];
	while ((sm = scriptRe.exec(html))) {
		const content = sm[1];
		if (!content.includes('eval(function(p,a,c,k,e,d)')) continue;
		const unpacked = tryUnpackPackedScript(content);
		if (unpacked) unpackedCandidates.push(unpacked);
	}

	for (const unpacked of unpackedCandidates) {
		// common pattern: const source='https://.../uwu.m3u8'
		const sourceMatch = unpacked.match(/source\s*=\s*['"](https?:\/\/[^'"]+\.m3u8[^'"]*)['"]/i);
		if (sourceMatch) return sourceMatch[1];
		const anyM3u8 = unpacked.match(/https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*/i);
		if (anyM3u8) return anyM3u8[0].replace(/\\\//g, '/');

		// Some variants build a POST to the same kwik URL. Try to extract that form.
		const postMatch = unpacked.match(/const\s+form\s*=\s*\{([\s\S]*?)\};/i);
		const actionMatch = unpacked.match(/action\s*=\s*['"]([^'"]+)['"]/i) || unpacked.match(/https?:\/\/kwik\.[^"'\\\s]+\/[a-zA-Z0-9]+/i);
		if (postMatch && actionMatch) {
			const body: Record<string, string> = {};
			const pairRe = /(\w+)\s*:\s*['"]([^'"]*)['"]/g;
			let pm: RegExpExecArray | null;
			while ((pm = pairRe.exec(postMatch[1]))) body[pm[1]] = pm[2];
			const action = actionMatch[1] ?? actionMatch[0];
			const postUrl = action.startsWith('http') ? action : new URL(action, kwikUrl).toString();
			try {
				const res = await fetch(postUrl, {
					method: 'POST',
					headers: {
						...baseHeaders(kwikUrl),
						'Content-Type': 'application/x-www-form-urlencoded'
					},
					body: new URLSearchParams(body).toString(),
					redirect: 'manual'
				});
				const location = res.headers.get('location');
				if (location && location.includes('.m3u8')) return location;
				const text = await res.text();
				const m3 = text.match(/https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*/i);
				if (m3) return m3[0];
			} catch {
				// ignore and continue
			}
		}
	}

	return null;
}

export function pickBestSource(sources: PaheSourceItem[], preferredAudio = 'jpn'): PaheSourceItem | null {
	if (!sources.length) return null;
	const score = (s: PaheSourceItem) => {
		const q = parseInt(s.quality, 10) || 0;
		const audioBonus = s.audio?.toLowerCase() === preferredAudio ? 10000 : 0;
		return audioBonus + q;
	};
	return [...sources].sort((a, b) => score(b) - score(a))[0] ?? null;
}
