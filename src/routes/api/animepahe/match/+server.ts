import { json } from '@sveltejs/kit';
import { searchAnimePahe, titleScore } from '#lib/server/animepahe.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const title = (url.searchParams.get('title') ?? '').trim();
	const romaji = (url.searchParams.get('romaji') ?? '').trim();

	if (!title && !romaji) {
		return json({ match: null, error: 'Missing title' }, { status: 400 });
	}

	try {
		const queries = [title, romaji].filter(Boolean);
		const seen = new Set<string>();
		const candidates: Array<{
			session: string;
			title: string;
			poster?: string | null;
			episodes?: number;
			confidence: number;
		}> = [];

		for (const q of queries) {
			const results = await searchAnimePahe(q);
			for (const r of results) {
				if (seen.has(r.session)) continue;
				seen.add(r.session);
				const confidence = titleScore(r.title, title, romaji);
				candidates.push({
					session: r.session,
					title: r.title,
					poster: r.poster ?? null,
					episodes: r.episodes,
					confidence
				});
			}
		}

		candidates.sort((a, b) => b.confidence - a.confidence);
		const best = candidates[0] ?? null;
		const match = best && best.confidence >= 45 ? best : null;

		return json({ match, candidates: candidates.slice(0, 5) });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'AnimePahe match failed';
		return json({ match: null, error: message }, { status: 502 });
	}
};
