import { json } from '@sveltejs/kit';
import { getAnimePaheSources, pickBestSource, resolveKwikToM3u8 } from '#lib/server/animepahe.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const animeSession = (url.searchParams.get('animeSession') ?? '').trim();
	const episodeSession = (url.searchParams.get('episodeSession') ?? '').trim();
	const audio = (url.searchParams.get('audio') ?? 'jpn').trim().toLowerCase();

	if (!animeSession || !episodeSession) {
		return json({ error: 'Missing animeSession or episodeSession' }, { status: 400 });
	}

	try {
		const sources = await getAnimePaheSources(animeSession, episodeSession);
		if (sources.length === 0) {
			return json({ error: 'No sources found for this episode' }, { status: 404 });
		}

		const selected = pickBestSource(sources, audio) ?? sources[0];
		const m3u8 = await resolveKwikToM3u8(selected.url);
		if (!m3u8) {
			return json(
				{
					error: 'Could not resolve stream URL',
					sources: sources.map((s) => ({
						quality: s.quality,
						audio: s.audio ?? null,
						fansub: s.fansub ?? null
					}))
				},
				{ status: 502 }
			);
		}

		const proxied = `/api/animepahe/proxy?url=${encodeURIComponent(m3u8)}`;

		return json({
			m3u8,
			streamUrl: proxied,
			quality: selected.quality,
			audio: selected.audio ?? null,
			fansub: selected.fansub ?? null,
			referer: 'https://kwik.cx/',
			sources: sources.map((s) => ({
				quality: s.quality,
				audio: s.audio ?? null,
				fansub: s.fansub ?? null
			}))
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to resolve stream';
		return json({ error: message }, { status: 502 });
	}
};
