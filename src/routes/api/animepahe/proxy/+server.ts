import type { RequestHandler } from './$types';

const UPSTREAM_HEADERS: Record<string, string> = {
	'User-Agent':
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
	Accept: '*/*',
	'Accept-Language': 'en-US,en;q=0.9',
	Origin: 'https://kwik.cx',
	Referer: 'https://kwik.cx/'
};

function isAllowedUrl(value: string): boolean {
	try {
		const u = new URL(value);
		return u.protocol === 'https:' || u.protocol === 'http:';
	} catch {
		return false;
	}
}

function rewritePlaylist(playlist: string, playlistUrl: string, proxyBase: string): string {
	const lines = playlist.split(/\r?\n/);
	const out: string[] = [];

	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed) {
			out.push(line);
			continue;
		}

		if (trimmed.startsWith('#')) {
			// Rewrite URI="..." inside tags like EXT-X-KEY, EXT-X-MAP
			const rewritten = line.replace(/URI="([^"]+)"/g, (_m, uri: string) => {
				const abs = new URL(uri, playlistUrl).toString();
				return `URI="${proxyBase}?url=${encodeURIComponent(abs)}"`;
			});
			out.push(rewritten);
			continue;
		}

		// URI line (segment or nested playlist)
		try {
			const abs = new URL(trimmed, playlistUrl).toString();
			out.push(`${proxyBase}?url=${encodeURIComponent(abs)}`);
		} catch {
			out.push(line);
		}
	}

	return out.join('\n');
}

export const GET: RequestHandler = async ({ url, fetch }) => {
	const target = (url.searchParams.get('url') ?? '').trim();
	if (!target || !isAllowedUrl(target)) {
		return new Response('Missing or invalid url', { status: 400 });
	}

	try {
		const upstream = await fetch(target, {
			headers: UPSTREAM_HEADERS,
			redirect: 'follow'
		});

		if (!upstream.ok) {
			return new Response(`Upstream error ${upstream.status}`, { status: 502 });
		}

		const contentType = upstream.headers.get('content-type') ?? '';
		const targetUrl = upstream.url || target;
		const isPlaylist =
			targetUrl.includes('.m3u8') ||
			contentType.includes('mpegurl') ||
			contentType.includes('application/vnd.apple.mpegurl');

		if (isPlaylist) {
			const text = await upstream.text();
			const rewritten = rewritePlaylist(text, targetUrl, `${url.origin}/api/animepahe/proxy`);
			return new Response(rewritten, {
				status: 200,
				headers: {
					'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
					'Cache-Control': 'no-store',
					'Access-Control-Allow-Origin': '*'
				}
			});
		}

		// Binary segment/key passthrough
		const body = await upstream.arrayBuffer();
		const headers = new Headers();
		headers.set('Content-Type', contentType || 'application/octet-stream');
		headers.set('Cache-Control', 'public, max-age=3600');
		headers.set('Access-Control-Allow-Origin', '*');
		const contentLength = upstream.headers.get('content-length');
		if (contentLength) headers.set('Content-Length', contentLength);

		return new Response(body, { status: 200, headers });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Proxy failed';
		return new Response(message, { status: 502 });
	}
};
