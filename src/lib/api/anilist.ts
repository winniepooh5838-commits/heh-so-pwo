export interface AnimeTitle {
	romaji: string;
	english: string | null;
	native?: string | null;
}

export interface AnimeCover {
	extraLarge: string;
	large: string;
	color?: string | null;
}

export interface AnimeTrailer {
	id: string;
	site: string;
	thumbnail?: string | null;
}

export interface AnimeStudio {
	name: string;
}

export interface AnimeExternalLink {
	id: number;
	site: string;
	url: string;
	type?: string | null;
	color?: string | null;
}

export interface AnimeStreamingEpisode {
	title: string;
	thumbnail?: string | null;
	url: string;
	site?: string | null;
}

export interface AnimeMedia {
	id: number;
	title: AnimeTitle;
	coverImage: AnimeCover;
	bannerImage?: string | null;
	description?: string | null;
	genres: string[];
	averageScore?: number | null;
	episodes?: number | null;
	duration?: number | null;
	season?: string | null;
	seasonYear?: number | null;
	format?: string | null;
	status?: string | null;
	popularity?: number | null;
	trailer?: AnimeTrailer | null;
	studios?: { nodes: AnimeStudio[] };
	nextAiringEpisode?: { episode: number; timeUntilAiring: number } | null;
	externalLinks?: AnimeExternalLink[];
	streamingEpisodes?: AnimeStreamingEpisode[];
}

export function formatTimeUntilAiring(seconds: number): string {
	if (seconds <= 0) return 'Airing now';
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	const mins = Math.floor((seconds % 3600) / 60);
	if (days > 0) return `${days}d ${hours}h`;
	if (hours > 0) return `${hours}h ${mins}m`;
	return `${mins}m`;
}

export function getDisplayTitle(media: Pick<AnimeMedia, 'title'>): string {
	return media.title.english || media.title.romaji || 'Untitled';
}

export function stripHtml(html?: string | null): string {
	if (!html) return '';
	return html
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<[^>]+>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#039;|&apos;/g, "'")
		.replace(/\s+/g, ' ')
		.trim();
}

const ANILIST_URL = 'https://graphql.anilist.co';

const MEDIA_FIELDS = `
	id
	title { romaji english native }
	coverImage { extraLarge large color }
	bannerImage
	description(asHtml: false)
	genres
	averageScore
	episodes
	duration
	season
	seasonYear
	format
	status
	popularity
	trailer { id site thumbnail }
	studios(isMain: true) { nodes { name } }
	nextAiringEpisode { episode timeUntilAiring }
`;

async function queryAniList<T>(
	query: string,
	variables: Record<string, unknown> = {},
	fetchFn: typeof fetch = fetch
): Promise<T | null> {
	try {
		const res = await fetchFn(ANILIST_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json'
			},
			body: JSON.stringify({ query, variables })
		});
		if (!res.ok) return null;
		const json = await res.json();
		return (json?.data as T) ?? null;
	} catch {
		return null;
	}
}

export interface HomeCatalog {
	trending: AnimeMedia[];
	popular: AnimeMedia[];
	topRated: AnimeMedia[];
}

export async function fetchHomeCatalog(fetchFn: typeof fetch = fetch): Promise<HomeCatalog> {
	const query = `
		query HomeCatalog {
			trending: Page(page: 1, perPage: 12) {
				media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_FIELDS} }
			}
			popular: Page(page: 1, perPage: 12) {
				media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} }
			}
			topRated: Page(page: 1, perPage: 12) {
				media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${MEDIA_FIELDS} }
			}
		}
	`;

	const data = await queryAniList<{
		trending: { media: AnimeMedia[] };
		popular: { media: AnimeMedia[] };
		topRated: { media: AnimeMedia[] };
	}>(query, {}, fetchFn);

	if (!data) {
		return {
			trending: FALLBACK_ANIME,
			popular: [...FALLBACK_ANIME].reverse(),
			topRated: [...FALLBACK_ANIME].sort((a, b) => (b.averageScore ?? 0) - (a.averageScore ?? 0))
		};
	}

	return {
		trending: data.trending.media,
		popular: data.popular.media,
		topRated: data.topRated.media
	};
}

export async function searchAnime(
	search: string,
	genre?: string,
	fetchFn: typeof fetch = fetch
): Promise<AnimeMedia[]> {
	const query = `
		query SearchAnime($search: String, $genre: String) {
			Page(page: 1, perPage: 24) {
				media(
					type: ANIME
					search: $search
					genre: $genre
					sort: [POPULARITY_DESC, SCORE_DESC]
					isAdult: false
				) { ${MEDIA_FIELDS} }
			}
		}
	`;

	const variables: Record<string, unknown> = {};
	if (search.trim()) variables.search = search.trim();
	if (genre && genre !== 'All') variables.genre = genre;

	const data = await queryAniList<{ Page: { media: AnimeMedia[] } }>(query, variables, fetchFn);
	if (!data) {
		const q = search.trim().toLowerCase();
		return FALLBACK_ANIME.filter((item) => {
			const matchesQuery =
				!q ||
				item.title.romaji.toLowerCase().includes(q) ||
				(item.title.english ?? '').toLowerCase().includes(q);
			const matchesGenre = !genre || genre === 'All' || item.genres.includes(genre);
			return matchesQuery && matchesGenre;
		});
	}
	return data.Page.media;
}

export async function fetchAnimeById(
	id: number,
	fetchFn: typeof fetch = fetch
): Promise<{ media: AnimeMedia | null; recommendations: AnimeMedia[] }> {
	const query = `
		query AnimeDetail($id: Int!) {
			Media(id: $id, type: ANIME) {
				${MEDIA_FIELDS}
				externalLinks { id site url type color }
				streamingEpisodes { title thumbnail url site }
				recommendations(page: 1, perPage: 6, sort: RATING_DESC) {
					nodes {
						mediaRecommendation {
							${MEDIA_FIELDS}
						}
					}
				}
			}
		}
	`;

	const data = await queryAniList<{
		Media: AnimeMedia & {
			recommendations?: { nodes: Array<{ mediaRecommendation: AnimeMedia | null }> };
		};
	}>(query, { id }, fetchFn);

	if (!data?.Media) {
		const fallback = FALLBACK_ANIME.find((a) => a.id === id) ?? null;
		return {
			media: fallback,
			recommendations: FALLBACK_ANIME.filter((a) => a.id !== id).slice(0, 6)
		};
	}

	const recommendations = (data.Media.recommendations?.nodes ?? [])
		.map((n) => n.mediaRecommendation)
		.filter((m): m is AnimeMedia => Boolean(m));

	return { media: data.Media, recommendations };
}

export const ANIME_GENRES = [
	'All',
	'Action',
	'Adventure',
	'Comedy',
	'Drama',
	'Fantasy',
	'Mystery',
	'Romance',
	'Sci-Fi',
	'Slice of Life',
	'Supernatural',
	'Thriller'
];

export const FALLBACK_ANIME: AnimeMedia[] = [
	{
		id: 154587,
		title: { romaji: 'Sousou no Frieren', english: "Frieren: Beyond Journey's End" },
		coverImage: {
			extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587-gHSraOSa0nBG.jpg',
			large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx154587-gHSraOSa0nBG.jpg'
		},
		bannerImage: 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587-ivXNJ23SM1xB.jpg',
		description:
			'After a ten-year quest to defeat the Demon King, the elven mage Frieren embarks on a quiet, reflective journey to understand humanity and cherish fleeting memories.',
		genres: ['Adventure', 'Drama', 'Fantasy'],
		averageScore: 93,
		episodes: 28,
		duration: 24,
		season: 'FALL',
		seasonYear: 2023,
		format: 'TV',
		status: 'FINISHED',
		studios: { nodes: [{ name: 'MADHOUSE' }] },
		trailer: { id: 'Iwr1aLEDpe4', site: 'youtube' }
	},
	{
		id: 16498,
		title: { romaji: 'Shingeki no Kyojin', english: 'Attack on Titan' },
		coverImage: {
			extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-73IhOXpJZiMF.jpg',
			large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx16498-73IhOXpJZiMF.jpg'
		},
		bannerImage: 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/16498-8jpFCOcDmneX.jpg',
		description:
			'Several hundred years ago, humans were nearly exterminated by Titans. Eren Yeager vows to reclaim the world beyond the towering walls.',
		genres: ['Action', 'Drama', 'Fantasy', 'Mystery'],
		averageScore: 85,
		episodes: 25,
		duration: 24,
		season: 'SPRING',
		seasonYear: 2013,
		format: 'TV',
		status: 'FINISHED',
		studios: { nodes: [{ name: 'WIT STUDIO' }] },
		trailer: { id: 'M_OauHnAFc8', site: 'youtube' }
	},
	{
		id: 113415,
		title: { romaji: 'Jujutsu Kaisen', english: 'JUJUTSU KAISEN' },
		coverImage: {
			extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx113415-bbBWj4pEFseh.jpg',
			large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx113415-bbBWj4pEFseh.jpg'
		},
		bannerImage: 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/113415-jQBSkxWAAk83.jpg',
		description:
			'Yuji Itadori enters a secret world of Jujutsu Sorcerers after swallowing a powerful cursed talisman to protect his friends.',
		genres: ['Action', 'Drama', 'Supernatural'],
		averageScore: 85,
		episodes: 24,
		duration: 24,
		season: 'FALL',
		seasonYear: 2020,
		format: 'TV',
		status: 'FINISHED',
		studios: { nodes: [{ name: 'MAPPA' }] },
		trailer: { id: '4A_X-Dvl0ws', site: 'youtube' }
	},
	{
		id: 171018,
		title: { romaji: 'Dandadan', english: 'DAN DA DAN' },
		coverImage: {
			extraLarge: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx171018-2ldCj6QywuOa.jpg',
			large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx171018-2ldCj6QywuOa.jpg'
		},
		bannerImage: 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/171018-60q1b6gk2G61.jpg',
		description:
			'Momo believes in ghosts, Okarun believes in aliens—when they dare each other to prove it, both worlds collide in explosive supernatural chaos.',
		genres: ['Action', 'Comedy', 'Sci-Fi', 'Supernatural'],
		averageScore: 84,
		episodes: 12,
		duration: 24,
		season: 'FALL',
		seasonYear: 2024,
		format: 'TV',
		status: 'FINISHED',
		studios: { nodes: [{ name: 'Science SARU' }] },
		trailer: { id: '0XJxfbN36Uw', site: 'youtube' }
	}
];
