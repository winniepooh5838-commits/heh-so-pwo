import { json } from '@sveltejs/kit';
import { getAnimePaheEpisodes } from '#lib/server/animepahe.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const session = (url.searchParams.get('session') ?? '').trim();
	if (!session) {
		return json({ episodes: [], error: 'Missing session' }, { status: 400 });
	}

	try {
		const episodes = await getAnimePaheEpisodes(session);
		return json({
			episodes: episodes.map((ep) => ({
				id: ep.id,
				number: ep.episode,
				title: ep.title ?? `Episode ${ep.episode}`,
				snapshot: ep.snapshot ?? null,
				session: ep.session,
				filler: ep.filler ?? 0,
				duration: ep.duration ?? null
			}))
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to load episodes';
		return json({ episodes: [], error: message }, { status: 502 });
	}
};
