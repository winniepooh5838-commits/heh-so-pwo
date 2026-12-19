<script lang="ts">
	import { onMount } from 'svelte';
	import {
		AnimeShelf,
		CursorAura,
		HoloBadge,
		HoloButton,
		HoloInput,
		HoloTabs,
		HoloToast,
		VideoPlayer
	} from '#lib';
	import {
		formatTimeUntilAiring,
		getDisplayTitle,
		stripHtml,
		type AnimeMedia
	} from '#lib/api/anilist.js';
	import {
		loadCustomSource,
		loadProgress,
		loadWatchlist,
		recordEpisode,
		saveCustomSource,
		saveProgress,
		saveWatchlist
	} from '#lib/stores/watchlist.js';
	import type { ToastItem } from '#lib/components/ui/HoloToast.svelte';
	import type { PageProps } from './$types';

	const DEMO_HLS_STREAM = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

	let { data }: PageProps = $props();

	let selectedEpisode = $state(1);
	let playerMode = $state('native');
	let customSourceUrl = $state('');
	let sourceInput = $state('');
	let savedStartTime = $state(0);
	let watchlist = $state<AnimeMedia[]>([]);
	let toasts = $state<ToastItem[]>([]);
	let toastCounter = 0;

	const media = $derived(data.media);
	const title = $derived(getDisplayTitle(media));
	const synopsis = $derived(stripHtml(media.description));
	const studio = $derived(media.studios?.nodes?.[0]?.name ?? null);
	const inWatchlist = $derived(watchlist.some((item) => item.id === media.id));

	const episodeCount = $derived(Math.min(media.episodes ?? 12, 100));
	const episodes = $derived(Array.from({ length: episodeCount }, (_, i) => i + 1));

	const hasYoutubeTrailer = $derived(
		media.trailer?.site === 'youtube' && Boolean(media.trailer?.id)
	);
	const embedUrl = $derived(
		hasYoutubeTrailer
			? `https://www.youtube-nocookie.com/embed/${media.trailer!.id}?rel=0&modestbranding=1`
			: null
	);
	const streamingLinks = $derived(
		(media.externalLinks ?? []).filter((link) => link.type === 'STREAMING')
	);
	const streamingEpisodes = $derived(media.streamingEpisodes ?? []);
	const activeStreamSrc = $derived(customSourceUrl.trim() || DEMO_HLS_STREAM);
	const playerModeTabs = $derived(
		hasYoutubeTrailer
			? [
					{ id: 'native', label: 'Native Player' },
					{ id: 'trailer', label: 'Trailer' }
				]
			: [{ id: 'native', label: 'Native Player' }]
	);

	function syncEpisodeState(animeId: number, ep: number) {
		const savedUrl = loadCustomSource(animeId, ep);
		customSourceUrl = savedUrl;
		sourceInput = savedUrl;
		savedStartTime = loadProgress(animeId, ep);
	}

	onMount(() => {
		watchlist = loadWatchlist();
		recordEpisode(media, selectedEpisode);
		syncEpisodeState(media.id, selectedEpisode);
	});

	$effect(() => {
		void media.id;
		selectedEpisode = 1;
		playerMode = 'native';
		syncEpisodeState(media.id, 1);
	});

	function pushToast(toastTitle: string, detail?: string) {
		const id = ++toastCounter;
		toasts = [...toasts.slice(-2), { id, title: toastTitle, detail }];
		setTimeout(() => {
			toasts = toasts.filter((t) => t.id !== id);
		}, 3000);
	}

	function selectEpisode(ep: number) {
		selectedEpisode = ep;
		playerMode = 'native';
		syncEpisodeState(media.id, ep);
		recordEpisode(media, ep);
		pushToast(`Episode ${ep}`, customSourceUrl ? 'Loaded custom stream' : 'Ready to play');
	}

	function applyCustomSource(e: SubmitEvent) {
		e.preventDefault();
		const trimmed = sourceInput.trim();
		saveCustomSource(media.id, selectedEpisode, trimmed);
		customSourceUrl = trimmed;
		savedStartTime = 0;
		playerMode = 'native';
		pushToast(
			trimmed ? 'Stream Loaded' : 'Reset to Demo Stream',
			`Episode ${selectedEpisode}`
		);
	}

	function handleProgress(time: number, dur: number) {
		if (dur > 0) {
			saveProgress(media.id, selectedEpisode, time);
		}
	}

	function handleEpisodeEnded() {
		if (selectedEpisode < episodeCount) {
			selectEpisode(selectedEpisode + 1);
			pushToast('Up Next', `Auto-selected Episode ${selectedEpisode}`);
		}
	}

	function toggleWatchlist() {
		if (inWatchlist) {
			watchlist = watchlist.filter((item) => item.id !== media.id);
			pushToast('Removed from My List', title);
		} else {
			watchlist = [media, ...watchlist];
			pushToast('Added to My List', title);
		}
		saveWatchlist(watchlist);
	}
</script>

<svelte:head>
	<title>{title} — Nimeko</title>
</svelte:head>

<div class="page" style:--holo-intensity="0.85">
	<CursorAura enabled={true} />
	<HoloToast {toasts} ondismiss={(id) => (toasts = toasts.filter((t) => t.id !== id))} />

	<header class="shell topbar">
		<a href="/" class="brand" aria-label="Nimeko home">
			<img src="/nimeko.png" alt="Nimeko" class="brand-icon" />
			<span class="fw-bold type-md">Nimeko</span>
		</a>

		<div class="cluster" style:--cluster-gap="var(--space-2)">
			<a href="/" class="nav-link">
				<HoloButton variant="ghost" size="sm">← Back to Discover</HoloButton>
			</a>
			<HoloButton
				variant={inWatchlist ? 'prism' : 'chrome'}
				size="sm"
				onclick={toggleWatchlist}
			>
				{inWatchlist ? 'In My List' : '+ My List'}
			</HoloButton>
		</div>
	</header>

	<main class="shell main-content stack" style:--stack-gap="var(--space-10)">
		<!-- Player Stage -->
		<section class="stack" style:--stack-gap="var(--space-4)">
			<div class="row" style="flex-wrap: wrap;">
				<HoloTabs items={playerModeTabs} bind:value={playerMode} />
				<HoloBadge variant={customSourceUrl ? 'prism' : 'mercury'}>
					{playerMode === 'trailer'
						? 'Official Trailer'
						: customSourceUrl
							? `EP ${selectedEpisode} · Custom Stream`
							: `EP ${selectedEpisode} · Demo HLS Stream`}
				</HoloBadge>
			</div>

			<div class="player-layout">
				<div class="stack" style:--stack-gap="var(--space-3)">
					<div class="player-stage">
						{#if playerMode === 'trailer' && embedUrl}
							<iframe
								src={embedUrl}
								title={`${title} official trailer`}
								allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
								allowfullscreen
								class="player-iframe"
							></iframe>
						{:else}
							<VideoPlayer
								src={activeStreamSrc}
								poster={media.bannerImage || media.coverImage.extraLarge}
								title={`${title} — Episode ${selectedEpisode}`}
								badge={customSourceUrl ? 'HLS / MP4' : 'DEMO HLS'}
								startTime={savedStartTime}
								onprogress={handleProgress}
								onended={handleEpisodeEnded}
							/>
						{/if}
					</div>

					<form class="source-bar" onsubmit={applyCustomSource}>
						<div class="source-input">
							<HoloInput
								placeholder="Paste licensed .m3u8 or .mp4 stream URL for this episode..."
								bind:value={sourceInput}
								aria-label="Custom stream URL"
							/>
						</div>
						<HoloButton type="submit" variant="chrome" size="md">Load Stream</HoloButton>
						{#if customSourceUrl}
							<HoloButton
								variant="ghost"
								size="md"
								onclick={() => {
									sourceInput = '';
									saveCustomSource(media.id, selectedEpisode, '');
									customSourceUrl = '';
									pushToast('Cleared Custom Stream', `Episode ${selectedEpisode}`);
								}}
							>
								Reset
							</HoloButton>
						{/if}
					</form>
				</div>

				<aside class="episode-panel stack" style:--stack-gap="var(--space-3)">
					<div class="row">
						<span class="type-xs mono subtle">EPISODES</span>
						<span class="type-xs mono subtle">{episodeCount} TOTAL</span>
					</div>

					<div class="episode-grid">
						{#each episodes as ep (ep)}
							<button
								type="button"
								class="ep-btn mono"
								data-active={selectedEpisode === ep ? '' : undefined}
								onclick={() => selectEpisode(ep)}
							>
								{String(ep).padStart(2, '0')}
							</button>
						{/each}
					</div>
				</aside>
			</div>
		</section>

		<!-- Metadata & Synopsis -->
		<section class="detail-grid">
			<div class="detail-poster">
				<img src={media.coverImage.extraLarge || media.coverImage.large} alt={title} />
			</div>

			<div class="stack" style:--stack-gap="var(--space-4)">
				<div class="cluster" style:--cluster-gap="var(--space-2)">
					{#if media.averageScore}
						<HoloBadge variant="chrome">{(media.averageScore / 10).toFixed(1)} Score</HoloBadge>
					{/if}
					{#if media.format}
						<HoloBadge variant="mercury">{media.format}</HoloBadge>
					{/if}
					{#if media.status}
						<HoloBadge variant="live">{media.status.replaceAll('_', ' ')}</HoloBadge>
					{/if}
					{#if studio}
						<HoloBadge variant="prism">{studio}</HoloBadge>
					{/if}
					{#if media.nextAiringEpisode}
						<HoloBadge variant="live">
							Ep {media.nextAiringEpisode.episode} in {formatTimeUntilAiring(media.nextAiringEpisode.timeUntilAiring)}
						</HoloBadge>
					{/if}
				</div>

				<h1 class="type-xl fw-bold">{title}</h1>

				{#if media.title.romaji && media.title.romaji !== title}
					<p class="type-sm subtle">{media.title.romaji}</p>
				{/if}

				{#if synopsis}
					<p class="type-md muted detail-synopsis">{synopsis}</p>
				{/if}

				<div class="meta-strip">
					{#if media.seasonYear}
						<div class="meta-cell">
							<span class="type-xs mono subtle">YEAR</span>
							<span class="type-sm fw-semibold">{media.season ?? ''} {media.seasonYear}</span>
						</div>
					{/if}
					{#if media.episodes}
						<div class="meta-cell">
							<span class="type-xs mono subtle">EPISODES</span>
							<span class="type-sm fw-semibold">{media.episodes}</span>
						</div>
					{/if}
					{#if media.duration}
						<div class="meta-cell">
							<span class="type-xs mono subtle">DURATION</span>
							<span class="type-sm fw-semibold">{media.duration} min</span>
						</div>
					{/if}
				</div>

				{#if media.genres.length}
					<div class="cluster" style:--cluster-gap="var(--space-2)">
						{#each media.genres as genre (genre)}
							<span class="genre-pill type-xs mono">{genre}</span>
						{/each}
					</div>
				{/if}

				{#if streamingLinks.length > 0}
					<div class="stack" style:--stack-gap="var(--space-2)" style="padding-top: 0.25rem;">
						<span class="type-xs mono subtle">WATCH OFFICIALLY ON</span>
						<div class="cluster" style:--cluster-gap="var(--space-2)">
							{#each streamingLinks as link (link.id)}
								<a href={link.url} target="_blank" rel="noopener noreferrer" class="stream-link">
									<HoloButton variant="mercury" size="sm">
										{link.site} ↗
									</HoloButton>
								</a>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</section>

		{#if streamingEpisodes.length > 0}
			<section class="stack" style:--stack-gap="var(--space-4)">
				<div class="row">
					<div class="stack" style:--stack-gap="0.15rem">
						<span class="type-xs mono subtle">ANILIST · OFFICIAL STREAMS</span>
						<h2 class="type-lg fw-bold">Available Episodes</h2>
					</div>
					<span class="type-xs mono subtle">{streamingEpisodes.length} EPISODES</span>
				</div>

				<div class="stream-ep-grid">
					{#each streamingEpisodes as ep (ep.url)}
						<a
							href={ep.url}
							target="_blank"
							rel="noopener noreferrer"
							class="stream-ep-card"
						>
							{#if ep.thumbnail}
								<img src={ep.thumbnail} alt={ep.title} loading="lazy" class="stream-ep-thumb" />
							{/if}
							<div class="stream-ep-info">
								<span class="type-sm fw-medium stream-ep-title">{ep.title}</span>
								{#if ep.site}
									<span class="type-xs mono subtle">{ep.site} ↗</span>
								{/if}
							</div>
						</a>
					{/each}
				</div>
			</section>
		{/if}

		{#if data.recommendations.length > 0}
			<AnimeShelf
				title="More Like This"
				eyebrow="RECOMMENDATIONS"
				items={data.recommendations}
				layout="grid"
			/>
		{/if}
	</main>
</div>

<style>
	.page {
		position: relative;
		min-height: 100dvh;
		padding-bottom: var(--space-16);
		background: var(--bg-void);
		color: var(--fg-primary);
	}

	.topbar {
		position: relative;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
		padding-block: var(--space-5);
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		text-decoration: none;
		color: var(--fg-primary);
	}

	.brand-icon {
		width: 2rem;
		height: 2rem;
		object-fit: contain;
		flex-shrink: 0;
	}

	.nav-link {
		text-decoration: none;
	}

	.main-content {
		position: relative;
		z-index: 2;
	}

	.player-layout {
		display: grid;
		grid-template-columns: 1fr;
		gap: var(--space-5);
	}

	@media (min-width: 60rem) {
		.player-layout {
			grid-template-columns: minmax(0, 1fr) 18rem;
			align-items: start;
		}
	}

	.player-stage {
		position: relative;
		aspect-ratio: 16 / 9;
		border-radius: var(--radius-lg);
		overflow: hidden;
		background: oklch(0.08 0 0);
	}

	.player-iframe {
		width: 100%;
		height: 100%;
		border: 0;
	}

	.source-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.source-input {
		flex: 1 1 18rem;
	}

	.episode-panel {
		padding: var(--space-4);
		border-radius: var(--radius-lg);
		background: var(--bg-obsidian);
		max-height: 30rem;
		overflow-y: auto;
	}

	.episode-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(2.85rem, 1fr));
		gap: 0.45rem;
	}

	.ep-btn {
		height: 2.35rem;
		border-radius: var(--radius-control);
		border: 0;
		font-size: 0.78rem;
		font-weight: 550;
		color: var(--fg-secondary);
		background: var(--bg-mercury-2);
		transition:
			background var(--duration-fast) var(--ease-mercury),
			color var(--duration-fast) var(--ease-mercury);
	}

	.ep-btn:hover {
		color: var(--fg-primary);
		background: color-mix(in oklab, var(--accent) 18%, var(--bg-mercury-2));
	}

	.ep-btn[data-active] {
		color: oklch(0.99 0 0);
		background: var(--accent);
	}

	.detail-grid {
		display: grid;
		grid-template-columns: 1fr;
		gap: var(--space-6);
		align-items: start;
	}

	@media (min-width: 48rem) {
		.detail-grid {
			grid-template-columns: 13.5rem minmax(0, 1fr);
		}
	}

	.detail-poster {
		border-radius: var(--radius-md);
		overflow: hidden;
		background: var(--bg-obsidian);
		aspect-ratio: 3 / 4.25;
	}

	.detail-poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.detail-synopsis {
		max-width: 52rem;
		line-height: 1.65;
	}

	.meta-strip {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-6);
		padding: var(--space-4) var(--space-5);
		border-radius: var(--radius-md);
		background: var(--bg-obsidian);
	}

	.meta-cell {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.genre-pill {
		padding: 0.3rem 0.65rem;
		border-radius: var(--radius-xs);
		background: var(--bg-obsidian);
		color: var(--fg-secondary);
	}

	.stream-link {
		text-decoration: none;
		display: inline-flex;
	}

	.stream-ep-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 15.5rem), 1fr));
		gap: var(--space-4);
	}

	.stream-ep-card {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border-radius: var(--radius-md);
		background: var(--bg-obsidian);
		text-decoration: none;
		color: var(--fg-primary);
		transition: transform var(--duration-fast) var(--ease-mercury);
	}

	.stream-ep-card:hover {
		transform: translateY(-3px);
	}

	.stream-ep-thumb {
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		background: var(--bg-mercury-2);
	}

	.stream-ep-info {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.7rem 0.85rem;
	}

	.stream-ep-title {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		line-height: 1.35;
	}
</style>
