import { fetchHomeCatalog } from '#lib/api/anilist.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const catalog = await fetchHomeCatalog(fetch);
	return { catalog };
};
