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
