<script lang="ts">
	import { onMount } from 'svelte';
	import {
		AnimeHero,
		AnimeShelf,
		CursorAura,
		HoloBadge,
		HoloButton,
		HoloCommand,
		HoloToast,
		Sidebar
	} from '#lib';
	import {
		ANIME_GENRES,
		getDisplayTitle,
		searchAnime,
		type AnimeMedia
	} from '#lib/api/anilist.js';
	import {
		loadHistory,
		loadWatchlist,
		saveWatchlist,
		type HistoryEntry
	} from '#lib/stores/watchlist.js';
	import type { CommandItem } from '#lib/components/ui/HoloCommand.svelte';
	import type { ToastItem } from '#lib/components/ui/HoloToast.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	interface AccentPreset {
		id: string;
		label: string;
		hue: number;
		chroma: number;
	}

	const accentPresets: AccentPreset[] = [
		{ id: 'purple', label: 'Purple', hue: 292, chroma: 0.21 },
		{ id: 'cobalt', label: 'Cobalt', hue: 256, chroma: 0.21 },
		{ id: 'crimson', label: 'Crimson', hue: 14, chroma: 0.21 },
		{ id: 'emerald', label: 'Emerald', hue: 162, chroma: 0.17 },
		{ id: 'mono', label: 'Pure Ink', hue: 260, chroma: 0.0 }
	];

	const sidebarItems = [
		{ id: 'discover', label: 'Home', icon: 'home' as const },
		{ id: 'browse', label: 'Browse', icon: 'browse' as const },
		{ id: 'trending', label: 'Trending', icon: 'trending' as const },
		{ id: 'mylist', label: 'My List', icon: 'mylist' as const },
		{ id: 'lab', label: 'Iridcury Lab', icon: 'lab' as const, href: '/lab', external: true },
		{ id: 'settings', label: 'Settings', icon: 'settings' as const }
	];

	let activeTab = $state('discover');
	let activeAccentId = $state('purple');
	let searchQuery = $state('');
	let selectedGenre = $state('All');
	let searchResults = $state<AnimeMedia[]>([]);
	let isSearching = $state(false);
	let watchlist = $state<AnimeMedia[]>([]);
	let history = $state<HistoryEntry[]>([]);
	let spotlightIndex = $state(0);
	let commandOpen = $state(false);
	let toasts = $state<ToastItem[]>([]);
	let toastCounter = 0;
	let searchTimer: ReturnType<typeof setTimeout> | undefined;

	const activeAccent = $derived(
		accentPresets.find((a) => a.id === activeAccentId) ?? accentPresets[0]
	);

	const spotlightPool = $derived(data.catalog.trending.slice(0, 5));
	const featured = $derived(spotlightPool[spotlightIndex] ?? data.catalog.trending[0]);
	const featuredInWatchlist = $derived(
		featured ? watchlist.some((item) => item.id === featured.id) : false
	);
	const historyMedia = $derived(history.map((entry) => entry.media));

	onMount(() => {
		watchlist = loadWatchlist();
		history = loadHistory();
	});

	function pushToast(title: string, detail?: string) {
		const id = ++toastCounter;
		toasts = [...toasts.slice(-2), { id, title, detail }];
		setTimeout(() => dismissToast(id), 3200);
	}

	function dismissToast(id: number) {
		toasts = toasts.filter((t) => t.id !== id);
	}

	function toggleWatchlist(media: AnimeMedia) {
		const exists = watchlist.some((item) => item.id === media.id);
		if (exists) {
			watchlist = watchlist.filter((item) => item.id !== media.id);
			pushToast('Removed from My List', getDisplayTitle(media));
		} else {
			watchlist = [media, ...watchlist];
			pushToast('Added to My List', getDisplayTitle(media));
		}
		saveWatchlist(watchlist);
	}

	async function runSearch(query: string, genre: string) {
		isSearching = true;
		searchResults = await searchAnime(query, genre);
		isSearching = false;
	}

	function handleSearchValue(val: string) {
		searchQuery = val;
		if (searchTimer) clearTimeout(searchTimer);

		if (val.trim()) {
			activeTab = 'browse';
			searchTimer = setTimeout(() => {
				runSearch(val, selectedGenre);
			}, 300);
		} else if (selectedGenre === 'All') {
			searchResults = [];
		} else {
			runSearch('', selectedGenre);
		}
	}

	function prevSpotlight() {
		if (!spotlightPool.length) return;
		spotlightIndex = (spotlightIndex - 1 + spotlightPool.length) % spotlightPool.length;
	}

	function selectGenre(genre: string) {
		selectedGenre = genre;
		activeTab = 'browse';
		if (genre === 'All' && !searchQuery.trim()) {
			searchResults = [];
			return;
		}
		runSearch(searchQuery, genre);
	}

	function nextSpotlight() {
		if (!spotlightPool.length) return;
		spotlightIndex = (spotlightIndex + 1) % spotlightPool.length;
	}

	const commandItems = $derived<CommandItem[]>([
		{
			id: 'nav-discover',
			group: 'NAV',
			label: 'Go to Discover',
			action: () => (activeTab = 'discover')
		},
		{
			id: 'nav-browse',
			group: 'NAV',
			label: 'Browse & Filter Anime',
			action: () => (activeTab = 'browse')
		},
		{
			id: 'nav-mylist',
			group: 'NAV',
			label: `Open My List (${watchlist.length})`,
			action: () => (activeTab = 'mylist')
		},
		{
			id: 'nav-lab',
			group: 'DEV',
			label: 'Open Iridcury UI Lab',
			action: () => {
				window.location.href = '/lab';
			}
		},
		...accentPresets.map((a) => ({
			id: `accent-${a.id}`,
			group: 'ACCENT',
			label: `Set Accent: ${a.label}`,
			action: () => {
				activeAccentId = a.id;
				pushToast(`Accent: ${a.label}`, `OKLCH hue ${a.hue}°`);
			}
		}))
	]);

</script>

<div
	class="app-shell"
	style:--accent-hue={activeAccent.hue}
	style:--accent-chroma={activeAccent.chroma}
	style:--holo-intensity="0.85"
>
	<CursorAura enabled={true} />
	<HoloCommand bind:open={commandOpen} items={commandItems} />
	<HoloToast {toasts} ondismiss={dismissToast} />

	<Sidebar
		items={sidebarItems}
		activeId={activeTab}
		watchlistCount={watchlist.length}
		onSelect={(id) => {
			if (id === 'trending') {
				activeTab = 'discover';
				return;
			}
			activeTab = id;
		}}
		onOpenCommand={() => (commandOpen = true)}
	/>

	<div class="workspace">
		<div class="workspace-search">
			<div class="search-bar">
				<svg class="search-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="11" cy="11" r="8" />
					<path d="m21 21-4.3-4.3" />
				</svg>
				<input
					type="search"
					value={searchQuery}
					placeholder="Search Anime"
					aria-label="Search Anime"
					class="search-input"
					oninput={(e) => handleSearchValue((e.currentTarget as HTMLInputElement).value)}
				/>
				<button type="button" class="search-kbd mono" onclick={() => (commandOpen = true)} aria-label="Open command palette">
					⌘K
				</button>
			</div>
		</div>

		<main class="main-content stack" style:--stack-gap="var(--space-8)">
		{#if activeTab === 'discover'}
			{#if featured}
				<AnimeHero
					media={featured}
					inWatchlist={featuredInWatchlist}
					onToggleWatchlist={toggleWatchlist}
					slideIndex={spotlightIndex}
					slideTotal={spotlightPool.length}
					onPrev={prevSpotlight}
					onNext={nextSpotlight}
				/>
			{/if}

			<div class="genre-strip">
				{#each ANIME_GENRES as genre (genre)}
					<button
						type="button"
						class="genre-chip"
						data-active={selectedGenre === genre ? '' : undefined}
						onclick={() => selectGenre(genre)}
					>
						{genre}
					</button>
				{/each}
			</div>

			{#if historyMedia.length > 0}
				<AnimeShelf
					title="Continue Watching"
					eyebrow="RECENT ACTIVITY"
					items={historyMedia}
					layout="row"
				/>
			{/if}

			<AnimeShelf
				title="Trending Now"
				eyebrow="LIVE · ANILIST"
				items={data.catalog.trending}
				layout="grid"
			/>

			<AnimeShelf
				title="Popular All-Time"
				eyebrow="COMMUNITY FAVORITES"
				items={data.catalog.popular}
				layout="grid"
			/>

			<AnimeShelf
				title="Top Rated"
				eyebrow="HIGHEST SCORED"
				items={data.catalog.topRated}
				layout="grid"
			/>
		{:else if activeTab === 'browse'}
			<section class="stack" style:--stack-gap="var(--space-5)">
				<div class="row" style="flex-wrap: wrap;">
					<div class="stack" style:--stack-gap="0.15rem">
						<span class="type-xs mono subtle">CATALOG</span>
						<h1 class="type-xl fw-bold">
							{searchQuery.trim()
								? `Results for "${searchQuery.trim()}"`
								: selectedGenre === 'All'
									? 'Browse Anime'
									: `${selectedGenre} Anime`}
						</h1>
					</div>
					{#if isSearching}
						<HoloBadge variant="live">Searching…</HoloBadge>
					{/if}
				</div>

				<div class="cluster" style:--cluster-gap="var(--space-2)">
					{#each ANIME_GENRES as genre (genre)}
						<button
							type="button"
							class="genre-chip"
							data-active={selectedGenre === genre ? '' : undefined}
							onclick={() => selectGenre(genre)}
						>
							{genre}
						</button>
					{/each}
				</div>

				{#if searchResults.length > 0}
					<AnimeShelf title="Matches" items={searchResults} layout="grid" />
				{:else if searchQuery.trim() || selectedGenre !== 'All'}
					<div class="empty-state stack" style:--stack-gap="var(--space-3)">
						<p class="type-md fw-semibold">
							{isSearching ? 'Loading anime…' : 'No anime matched that filter.'}
						</p>
						<p class="type-sm muted">Try clearing the search query or picking another genre.</p>
						<div>
							<HoloButton
								variant="mercury"
								size="sm"
								onclick={() => {
									searchQuery = '';
									selectedGenre = 'All';
									searchResults = [];
								}}
							>
								Reset Filters
							</HoloButton>
						</div>
					</div>
				{:else}
					<AnimeShelf
						title="Popular Right Now"
						eyebrow="PICK A GENRE OR SEARCH"
						items={data.catalog.popular}
						layout="grid"
					/>
				{/if}
			</section>
		{:else}
			<section class="stack" style:--stack-gap="var(--space-5)">
				<div class="stack" style:--stack-gap="0.15rem">
					<span class="type-xs mono subtle">SAVED LOCALLY</span>
					<h1 class="type-xl fw-bold">My List</h1>
				</div>

				{#if watchlist.length > 0}
					<AnimeShelf title="Watchlist" items={watchlist} layout="grid" />
				{:else}
					<div class="empty-state stack" style:--stack-gap="var(--space-3)">
						<p class="type-md fw-semibold">Your list is empty.</p>
						<p class="type-sm muted">
							Open any anime or click <strong>+ My List</strong> on the spotlight to save it here.
						</p>
						<div>
							<HoloButton variant="chrome" size="sm" onclick={() => (activeTab = 'discover')}>
								Discover Anime
							</HoloButton>
						</div>
					</div>
				{/if}
			</section>
		{/if}

		<footer class="footer row">
			<span class="type-xs subtle">
				Nimeko · Powered by Iridcury UI &amp; official AniList metadata / trailers.
			</span>
			<a href="/lab" class="type-xs mono subtle">Iridcury UI Lab</a>
		</footer>
		</main>
	</div>
</div>

<style>
	.app-shell {
		position: relative;
		display: flex;
		min-height: 100dvh;
		background: #0a0a0a;
		color: #f0f0f0;
	}

	.workspace {
		flex: 1;
		min-width: 0;
		padding: 0.9rem clamp(1rem, 2.5vw, 2rem) 4rem;
	}

	.workspace-search {
		display: flex;
		justify-content: center;
		margin-bottom: 1rem;
	}

	.search-bar {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		width: min(100%, 28rem);
		height: 2.4rem;
		padding-inline: 0.8rem;
		border-radius: 0.5rem;
		background: #141414;
		box-shadow:
			0 12px 26px -14px rgba(0, 0, 0, 0.82),
			0 2px 6px -2px rgba(0, 0, 0, 0.6);
		transition: background 160ms ease;
	}

	.search-bar:focus-within {
		background: #181818;
	}

	.search-icon {
		color: #8c8c8c;
		flex-shrink: 0;
	}

	.search-input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		color: #f0f0f0;
		font-size: 0.86rem;
		outline: none;
	}

	.search-input::placeholder {
		color: #8c8c8c;
	}

	.search-kbd {
		border: 0;
		background: transparent;
		color: #8c8c8c;
		font-size: 0.7rem;
		cursor: pointer;
		flex-shrink: 0;
	}

	.search-kbd:hover {
		color: #f0f0f0;
	}

	@media (max-width: 52rem) {
		.app-shell {
			flex-direction: column;
		}
	}

	.genre-strip {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		overflow-x: auto;
		padding-bottom: 0.25rem;
		scrollbar-width: none;
	}

	.genre-strip::-webkit-scrollbar {
		display: none;
	}

	.main-content {
		position: relative;
		z-index: 2;
	}

	.hero-wrap {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	.spotlight-controls {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	.spotlight-dot {
		width: 1.35rem;
		height: 0.25rem;
		border-radius: 2px;
		background: var(--bg-obsidian);
		transition:
			background var(--duration-fast) var(--ease-mercury),
			width var(--duration-fast) var(--ease-mercury);
	}

	.spotlight-dot[data-active] {
		width: 2.2rem;
		background: var(--accent);
	}

	.genre-chip {
		height: 2rem;
		padding-inline: 0.78rem;
		border-radius: var(--radius-control);
		border: 0;
		font-size: 0.8rem;
		font-weight: 550;
		color: var(--fg-secondary);
		background: var(--bg-obsidian);
		transition:
			color var(--duration-fast) var(--ease-mercury),
			background var(--duration-fast) var(--ease-mercury);
	}

	.genre-chip:hover {
		color: var(--fg-primary);
		background: var(--bg-mercury-3);
	}

	.genre-chip[data-active] {
		color: oklch(0.99 0 0);
		background: var(--accent);
	}

	.empty-state {
		padding: var(--space-10) var(--space-6);
		border-radius: var(--radius-lg);
		background: var(--bg-obsidian);
		align-items: center;
		text-align: center;
	}

	.lab-link {
		text-decoration: none;
	}

	.lab-link:hover {
		color: var(--accent);
	}

	.footer {
		padding-top: var(--space-6);
		flex-wrap: wrap;
	}
</style>
