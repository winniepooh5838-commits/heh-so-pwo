import type { RequestHandler } from './$types';

function isAllowedUrl(value: string): boolean {
	try {
		const u = new URL(value);
		return u.protocol === 'https:' || u.protocol === 'http:';
	} catch {
		return false;
	}
}

function sanitizeReferer(value: string | null): string {
	if (!value) return '';
	try {
		const u = new URL(value);
		if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
		return u.origin + '/';
	} catch {
		return '';
	}
}

function rewritePlaylist(playlist: string, playlistUrl: string, proxyBase: string, referer: string): string {
	const lines = playlist.split(/\r?\n/);
	const out: string[] = [];
	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed) {
			out.push(line);
			continue;
		}
		if (trimmed.startsWith('#')) {
			const rewritten = line.replace(/URI="([^"]+)"/g, (_m, uri: string) => {
				const abs = new URL(uri, playlistUrl).toString();
				const p = new URL(proxyBase);
				p.searchParams.set('url', abs);
				if (referer) p.searchParams.set('referer', referer);
				return `URI="${p.toString()}"`;
			});
			out.push(rewritten);
			continue;
		}
		try {
			const abs = new URL(trimmed, playlistUrl).toString();
			const p = new URL(proxyBase);
			p.searchParams.set('url', abs);
			if (referer) p.searchParams.set('referer', referer);
			out.push(p.toString());
		} catch {
			out.push(line);
		}
	}
	return out.join('\n');
}

export const GET: RequestHandler = async ({ url, fetch }) => {
	const target = (url.searchParams.get('url') ?? '').trim();
	const referer = sanitizeReferer(url.searchParams.get('referer'));

	if (!target || !isAllowedUrl(target)) {
		return new Response('Missing or invalid url', { status: 400 });
	}

	try {
		const headers: Record<string, string> = {
			'User-Agent':
				'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
			Accept: '*/*',
			'Accept-Language': 'en-US,en;q=0.9'
		};
		if (referer) {
			headers.Referer = referer;
			try {
				headers.Origin = new URL(referer).origin;
			} catch {
				// ignore
			}
		}

		const upstream = await fetch(target, { headers, redirect: 'follow' });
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
			const rewritten = rewritePlaylist(text, targetUrl, `${url.origin}/api/stream/proxy`, referer);
			return new Response(rewritten, {
				status: 200,
				headers: {
					'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
					'Cache-Control': 'no-store',
					'Access-Control-Allow-Origin': '*'
				}
			});
		}

		const body = await upstream.arrayBuffer();
		const out = new Headers();
		out.set('Content-Type', contentType || 'application/octet-stream');
		out.set('Cache-Control', 'public, max-age=3600');
		out.set('Access-Control-Allow-Origin', '*');
		const len = upstream.headers.get('content-length');
		if (len) out.set('Content-Length', len);
		return new Response(body, { status: 200, headers: out });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Proxy failed';
		return new Response(message, { status: 502 });
	}
};
