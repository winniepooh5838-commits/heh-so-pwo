<script lang="ts">
	import { onMount } from 'svelte';
	import {
		AnimeHero,
		AnimeShelf,
		CursorAura,
		HoloBadge,
		HoloButton,
		HoloCommand,
		HoloDock,
		HoloInput,
		HoloPopover,
		HoloTabs,
		HoloToast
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
	import type { DockAction } from '#lib/components/ui/HoloDock.svelte';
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

	const navTabs = [
		{ id: 'discover', label: 'Discover' },
		{ id: 'browse', label: 'Browse' },
		{ id: 'mylist', label: 'My List' }
	];

	let activeTab = $state('discover');
	let activeAccentId = $state('purple');
	let darkMode = $state(false);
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

	function handleSearchInput(e: Event) {
		const val = (e.currentTarget as HTMLInputElement).value;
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
		{
			id: 'toggle-theme',
			group: 'THEME',
			label: darkMode ? 'Switch to White Iridcury' : 'Switch to Obsidian Dark',
			action: () => (darkMode = !darkMode)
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

	const dockActions = $derived<DockAction[]>([
		{ id: 'cmd', label: 'Search', badge: '⌘K', onclick: () => (commandOpen = true) },
		{ id: 'discover', label: 'Discover', onclick: () => (activeTab = 'discover') },
		{ id: 'mylist', label: `List (${watchlist.length})`, onclick: () => (activeTab = 'mylist') },
		{
			id: 'theme',
			label: darkMode ? 'Light' : 'Dark',
			onclick: () => (darkMode = !darkMode)
		}
	]);
</script>

<div
	class="page"
	data-style={darkMode ? 'obsidian' : 'iridcury'}
	style:--accent-hue={activeAccent.hue}
	style:--accent-chroma={activeAccent.chroma}
	style:--holo-intensity="0.85"
>
	<CursorAura enabled={true} />
	<HoloCommand bind:open={commandOpen} items={commandItems} />
	<HoloToast {toasts} ondismiss={dismissToast} />
	<HoloDock actions={dockActions} />

	<header class="shell topbar">
		<div class="topbar-left">
			<a href="/" class="brand" aria-label="Nimeko home">
				<span class="brand-mark" aria-hidden="true"></span>
				<span class="fw-bold type-md">Nimeko</span>
			</a>

			<HoloTabs items={navTabs} bind:value={activeTab} />
		</div>

		<div class="topbar-right">
			<div class="search-wrap">
				<HoloInput
					type="search"
					placeholder="Search anime..."
					value={searchQuery}
					oninput={handleSearchInput}
					aria-label="Search anime"
				/>
			</div>

			<HoloPopover id="nimeko-theme" triggerLabel="Theme">
				<div class="stack" style:--stack-gap="var(--space-4)">
					<div class="stack" style:--stack-gap="var(--space-2)">
						<span class="type-xs mono subtle">MODE</span>
						<div class="cluster" style:--cluster-gap="var(--space-2)">
							<HoloButton
								variant={!darkMode ? 'chrome' : 'mercury'}
								size="sm"
								onclick={() => (darkMode = false)}
							>
								White
							</HoloButton>
							<HoloButton
								variant={darkMode ? 'chrome' : 'mercury'}
								size="sm"
								onclick={() => (darkMode = true)}
							>
								Obsidian
							</HoloButton>
						</div>
					</div>

					<div class="stack" style:--stack-gap="var(--space-2)">
						<span class="type-xs mono subtle">SINGLE ACCENT</span>
						<div class="cluster" style:--cluster-gap="var(--space-2)">
							{#each accentPresets as preset (preset.id)}
								<HoloButton
									variant={activeAccentId === preset.id ? 'prism' : 'mercury'}
									size="sm"
									onclick={() => (activeAccentId = preset.id)}
								>
									{preset.label}
								</HoloButton>
							{/each}
						</div>
					</div>

					<div class="cluster" style:--cluster-gap="var(--space-2)">
						<a href="/lab" class="lab-link type-xs mono subtle">Open Iridcury UI Lab →</a>
					</div>
				</div>
			</HoloPopover>
		</div>
	</header>

	<main class="shell main-content stack" style:--stack-gap="var(--space-10)">
		{#if activeTab === 'discover'}
			{#if featured}
				<div class="hero-wrap">
					<AnimeHero
						media={featured}
						inWatchlist={featuredInWatchlist}
						onToggleWatchlist={toggleWatchlist}
					/>
					{#if spotlightPool.length > 1}
						<div class="spotlight-controls">
							{#each spotlightPool as slide, i (slide.id)}
								<button
									type="button"
									class="spotlight-dot"
									data-active={i === spotlightIndex ? '' : undefined}
									aria-label={`Spotlight ${i + 1}: ${getDisplayTitle(slide)}`}
									onclick={() => (spotlightIndex = i)}
								></button>
							{/each}
							<HoloButton variant="ghost" size="sm" onclick={nextSpotlight}>Next →</HoloButton>
						</div>
					{/if}
				</div>
			{/if}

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

<style>
	.page {
		position: relative;
		min-height: 100dvh;
		padding-bottom: 6.5rem;
		background: var(--bg-void);
		color: var(--fg-primary);
		transition:
			background var(--duration-med) var(--ease-mercury),
			color var(--duration-med) var(--ease-mercury);
	}

	.topbar {
		position: relative;
		z-index: 10;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
		padding-block: var(--space-5);
	}

	.topbar-left,
	.topbar-right {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-4);
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		text-decoration: none;
		color: var(--fg-primary);
	}

	.brand-mark {
		width: 1.45rem;
		height: 1.45rem;
		border-radius: var(--radius-xs);
		background: linear-gradient(
			135deg,
			oklch(0.14 0 0) 0%,
			var(--accent) 58%,
			var(--accent-bright) 100%
		);
		box-shadow: 0 6px 16px -4px color-mix(in oklab, var(--accent) 45%, transparent);
	}

	.search-wrap {
		width: min(100%, 16rem);
	}

	.main-content {
		position: relative;
		z-index: 2;
		padding-top: var(--space-2);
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
