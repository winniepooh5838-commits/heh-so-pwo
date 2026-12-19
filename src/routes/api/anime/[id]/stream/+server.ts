import { json } from '@sveltejs/kit';
import { getAnikotoStreams } from '#lib/server/anikoto.js';
import type { RequestHandler } from './$types';

function pickHls(streams: Array<{ url: string; type: string; referer?: string; server?: string; priority?: number; default?: boolean }>) {
	const hls = streams.filter((s) => s?.type === 'hls' && typeof s.url === 'string' && s.url.includes('.m3u8'));
	if (!hls.length) return null;
	hls.sort((a, b) => {
		const ad = a.default ? 1 : 0;
		const bd = b.default ? 1 : 0;
		if (bd !== ad) return bd - ad;
		return (b.priority ?? 0) - (a.priority ?? 0);
	});
	return hls[0];
}

export const GET: RequestHandler = async ({ params, url }) => {
	const id = Number(params.id);
	const ep = Number(url.searchParams.get('ep') ?? '1');
	const audio = (url.searchParams.get('audio') ?? 'sub').toLowerCase() === 'dub' ? 'dub' : 'sub';

	if (!Number.isFinite(id) || id <= 0) {
		return json({ error: 'Invalid anime id' }, { status: 400 });
	}
	if (!Number.isFinite(ep) || ep <= 0) {
		return json({ error: 'Invalid episode number' }, { status: 400 });
	}

	try {
		const data = await getAnikotoStreams(id, ep, audio);
		const chosen = pickHls(data.streams ?? []);
		if (!chosen) {
			return json({ error: 'No playable HLS stream found', provider: data.provider, streams: data.streams ?? [] }, { status: 404 });
		}

		const proxied = `/api/stream/proxy?url=${encodeURIComponent(chosen.url)}&referer=${encodeURIComponent(chosen.referer || '')}`;
		return json({
			provider: data.provider,
			anilistId: id,
			episode: ep,
			audio,
			streamUrl: proxied,
			sourceUrl: chosen.url,
			server: chosen.server ?? null,
			referer: chosen.referer ?? null,
			subtitles: data.subtitles ?? [],
			intro: data.intro ?? null,
			outro: data.outro ?? null,
			streams: (data.streams ?? []).map((s: any) => ({
				type: s.type,
				server: s.server,
				priority: s.priority,
				default: !!s.default
			}))
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to resolve stream';
		return json({ error: message }, { status: 502 });
	}
};