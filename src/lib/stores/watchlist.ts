import type { AnimeMedia } from '#lib/api/anilist.js';

const WATCHLIST_KEY = 'nimeko:watchlist:v1';
const HISTORY_KEY = 'nimeko:history:v1';

export interface HistoryEntry {
	media: AnimeMedia;
	episode: number;
	updatedAt: number;
}

function isBrowser(): boolean {
	return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

export function loadWatchlist(): AnimeMedia[] {
	if (!isBrowser()) return [];
	try {
		const raw = localStorage.getItem(WATCHLIST_KEY);
		return raw ? (JSON.parse(raw) as AnimeMedia[]) : [];
	} catch {
		return [];
	}
}

export function saveWatchlist(list: AnimeMedia[]): void {
	if (!isBrowser()) return;
	try {
		localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
	} catch {
		// ignore quota errors
	}
}

export function loadHistory(): HistoryEntry[] {
	if (!isBrowser()) return [];
	try {
		const raw = localStorage.getItem(HISTORY_KEY);
		return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
	} catch {
		return [];
	}
}

export function saveHistory(entries: HistoryEntry[]): void {
	if (!isBrowser()) return;
	try {
		localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 12)));
	} catch {
		// ignore quota errors
	}
}

export function recordEpisode(media: AnimeMedia, episode: number): HistoryEntry[] {
	const current = loadHistory().filter((entry) => entry.media.id !== media.id);
	const next: HistoryEntry[] = [{ media, episode, updatedAt: Date.now() }, ...current].slice(0, 12);
	saveHistory(next);
	return next;
}

const PROGRESS_KEY = 'nimeko:progress:v1';
const SOURCES_KEY = 'nimeko:sources:v1';

export function loadProgress(animeId: number, episode: number): number {
	if (!isBrowser()) return 0;
	try {
		const raw = localStorage.getItem(PROGRESS_KEY);
		const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
		return map[`${animeId}:${episode}`] ?? 0;
	} catch {
		return 0;
	}
}

export function saveProgress(animeId: number, episode: number, time: number): void {
	if (!isBrowser()) return;
	try {
		const raw = localStorage.getItem(PROGRESS_KEY);
		const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
		map[`${animeId}:${episode}`] = time;
		localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
	} catch {
		// ignore quota errors
	}
}

export function loadCustomSource(animeId: number, episode: number): string {
	if (!isBrowser()) return '';
	try {
		const raw = localStorage.getItem(SOURCES_KEY);
		const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
		return map[`${animeId}:${episode}`] ?? '';
	} catch {
		return '';
	}
}

export function saveCustomSource(animeId: number, episode: number, url: string): void {
	if (!isBrowser()) return;
	try {
		const raw = localStorage.getItem(SOURCES_KEY);
		const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
		if (url.trim()) {
			map[`${animeId}:${episode}`] = url.trim();
		} else {
			delete map[`${animeId}:${episode}`];
		}
		localStorage.setItem(SOURCES_KEY, JSON.stringify(map));
	} catch {
		// ignore quota errors
	}
}
