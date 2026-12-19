import { json } from '@sveltejs/kit';
import { getAnikotoEpisodes } from '#lib/server/anikoto.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const id = Number(params.id);
	if (!Number.isFinite(id) || id <= 0) {
		return json({ error: 'Invalid anime id', episodes: [] }, { status: 400 });
	}

	try {
		const data = await getAnikotoEpisodes(id);
		return json({
			provider: 'anikoto',
			anilistId: id,
			title: data.title,
			malId: data.malId,
			episodes: data.episodes
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to load episodes';
		return json({ error: message, episodes: [] }, { status: 502 });
	}
};