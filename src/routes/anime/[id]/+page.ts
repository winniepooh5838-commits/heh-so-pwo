import { error } from '@sveltejs/kit';
import { fetchAnimeById } from '#lib/api/anilist.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
	const id = Number(params.id);
	if (!Number.isFinite(id) || id <= 0) {
		throw error(400, 'Invalid anime ID');
	}

	const { media, recommendations } = await fetchAnimeById(id, fetch);
	if (!media) {
		throw error(404, 'Anime not found');
	}

	return { media, recommendations };
};
