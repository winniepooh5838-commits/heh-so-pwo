import type { AnimeMedia } from '#lib/api/anilist.js';

export interface AnimePaheSearchResult {
	id: number;
	title: string;
	type?: string;
	episodes?: number;
	year?: number;
	poster?: string | null;
	session: string;
}

export interface AnimePaheEpisode {
	id?: number;
	number: number;
	title?: string;
	snapshot?: string | null;
	session: string;
	filler?: number;
	duration?: string;
}

export interface AnimePaheSource {
	url: string;
	quality: string;
	audio?: string;
	fansub?: string;
}

export interface AnimePaheMatch {
	session: string;
	title: string;
	poster?: string | null;
	episodes?: number;
	confidence: number;
}

export interface AnimePaheResolveResult {
	m3u8: string;
	streamUrl: string;
	quality: string;
	audio?: string;
	fansub?: string;
	referer: string;
}

export async function matchAnimePahe(
	media: Pick<AnimeMedia, 'id' | 'title'>,
	fetchFn: typeof fetch = fetch
): Promise<AnimePaheMatch | null> {
	const params = new URLSearchParams({
		anilistId: String(media.id),
		title: media.title.english || media.title.romaji || '',
		romaji: media.title.romaji || ''
	});
	const res = await fetchFn(`/api/animepahe/match?${params.toString()}`);
	if (!res.ok) return null;
	const data = (await res.json()) as { match: AnimePaheMatch | null };
	return data.match ?? null;
}

export async function fetchAnimePaheEpisodes(
	animeSession: string,
	fetchFn: typeof fetch = fetch
): Promise<AnimePaheEpisode[]> {
	const params = new URLSearchParams({ session: animeSession });
	const res = await fetchFn(`/api/animepahe/episodes?${params.toString()}`);
	if (!res.ok) return [];
	const data = (await res.json()) as { episodes: AnimePaheEpisode[] };
	return data.episodes ?? [];
}

export async function resolveAnimePaheStream(
	animeSession: string,
	episodeSession: string,
	fetchFn: typeof fetch = fetch
): Promise<AnimePaheResolveResult | null> {
	const params = new URLSearchParams({
		animeSession,
		episodeSession
	});
	const res = await fetchFn(`/api/animepahe/resolve?${params.toString()}`);
	if (!res.ok) return null;
	const data = (await res.json()) as AnimePaheResolveResult & { error?: string };
	if (data.error || !data.streamUrl) return null;
	return data;
}
