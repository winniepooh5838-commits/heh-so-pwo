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

export interface AnikotoStreamResult {
	provider: string;
	anilistId: number;
	episode: number;
	audio: 'sub' | 'dub';
	streamUrl: string;
	sourceUrl?: string;
	server?: string | null;
	referer?: string | null;
	subtitles?: Array<{ file: string; label: string; kind?: string; default?: boolean; language?: string }>;
	intro?: { start: number; end: number } | null;
	outro?: { start: number; end: number } | null;
	error?: string;
}

export async function fetchAnikotoEpisodes(
	anilistId: number,
	fetchFn: typeof fetch = fetch
): Promise<AnikotoEpisode[]> {
	const res = await fetchFn(`/api/anime/${anilistId}/episodes`);
	if (!res.ok) return [];
	const data = (await res.json()) as { episodes?: AnikotoEpisode[] };
	return data.episodes ?? [];
}

export async function resolveAnikotoStream(
	anilistId: number,
	episode: number,
	audio: 'sub' | 'dub' = 'sub',
	fetchFn: typeof fetch = fetch
): Promise<AnikotoStreamResult | null> {
	const params = new URLSearchParams({ ep: String(episode), audio });
	const res = await fetchFn(`/api/anime/${anilistId}/stream?${params.toString()}`);
	const data = (await res.json()) as AnikotoStreamResult;
	if (!res.ok || !data.streamUrl) return null;
	return data;
}
