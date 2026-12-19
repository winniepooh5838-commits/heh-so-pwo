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
		fetchAnimePaheEpisodes,
		matchAnimePahe,
		resolveAnimePaheStream,
		type AnimePaheEpisode,
		type AnimePaheMatch
	} from '#lib/api/animepahe.js';
	import {
		loadProgress,
		loadWatchlist,
		recordEpisode,
		saveProgress,
		saveWatchlist
	} from '#lib/stores/watchlist.js';
	import type { ToastItem } from '#lib/components/ui/HoloToast.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedEpisode = $state(1);
	let playerMode = $state('native');
	let watchlist = $state<AnimeMedia[]>([]);
	let toasts = $state<ToastItem[]>([]);
	let toastCounter = 0;

	let paheMatch = $state<AnimePaheMatch | null>(null);
	let paheEpisodes = $state<AnimePaheEpisode[]>([]);
	let paheLoading = $state(false);
	let paheError = $state('');
	let streamLoading = $state(false);
	let streamError = $state('');
	let activeStreamUrl = $state('');
	let activeQuality = $state('');
	let activeAudio = $state('');
	let manualSourceUrl = $state('');
	let manualInput = $state('');
	let savedStartTime = $state(0);
	let resolveRequest = 0;
	let loadRequest = 0;

	const media = $derived(data.media);
	const title = $derived(getDisplayTitle(media));
	const synopsis = $derived(stripHtml(media.description));
	const studio = $derived(media.studios?.nodes?.[0]?.name ?? null);
	const inWatchlist = $derived(watchlist.some((item) => item.id === media.id));

	const hasYoutubeTrailer = $derived(media.trailer?.site === 'youtube' && Boolean(media.trailer?.id));
	const embedUrl = $derived(
		hasYoutubeTrailer ? `https://www.youtube-nocookie.com/embed/${media.trailer!.id}?rel=0&modestbranding=1` : null
	);
	const streamingLinks = $derived((media.externalLinks ?? []).filter((link) => link.type === 'STREAMING'));
	const streamingEpisodes = $derived(media.streamingEpisodes ?? []);

	const displayEpisodeCount = $derived(paheEpisodes.length > 0 ? paheEpisodes.length : Math.min(media.episodes ?? 12, 100));
	const episodes = $derived.by(() => {
		if (paheEpisodes.length > 0) {
			return paheEpisodes.map((ep) => ({
				number: ep.number,
				label: ep.title || `Episode ${ep.number}`,
				session: ep.session,
				snapshot: ep.snapshot ?? null
			}));
		}
		return Array.from({ length: displayEpisodeCount }, (_, i) => ({
			number: i + 1,
			label: `Episode ${i + 1}`,
			session: null as string | null,
			snapshot: null as string | null
		}));
	});

	const selectedPaheEpisode = $derived(paheEpisodes.find((ep) => ep.number === selectedEpisode) ?? null);
	const activePoster = $derived(selectedPaheEpisode?.snapshot || media.bannerImage || media.coverImage.extraLarge);
	const playerModeTabs = $derived(
		hasYoutubeTrailer
			? [
					{ id: 'native', label: 'Native Player' },
					{ id: 'trailer', label: 'Trailer' }
				]
			: [{ id: 'native', label: 'Native Player' }]
	);

	const playerSrc = $derived(manualSourceUrl.trim() || activeStreamUrl);
	const playerBadge = $derived(
		manualSourceUrl.trim()
			? 'MANUAL'
			: activeQuality
				? `${activeQuality}${activeAudio ? ` · ${activeAudio.toUpperCase()}` : ''}`
				: paheMatch
					? 'ANIMEPAHE'
					: 'STREAM'
	);

	function pushToast(toastTitle: string, detail?: string) {
		const id = ++toastCounter;
		toasts = [...toasts.slice(-2), { id, title: toastTitle, detail }];
		setTimeout(() => {
			toasts = toasts.filter((t) => t.id !== id);
		}, 3200);
	}

	async function loadAnimePaheFor(mediaItem: AnimeMedia): Promise<{ match: AnimePaheMatch; episodes: AnimePaheEpisode[] } | null> {
		const req = ++loadRequest;
		paheLoading = true;
		paheError = '';
		paheMatch = null;
		paheEpisodes = [];
		activeStreamUrl = '';
		streamError = '';

		try {
			const match = await matchAnimePahe(mediaItem);
			if (req !== loadRequest) return null;
			if (!match) {
				paheError = 'No AnimePahe match found for this title. You can still paste a manual stream URL.';
				return null;
			}
			paheMatch = match;
			const eps = await fetchAnimePaheEpisodes(match.session);
			if (req !== loadRequest) return null;
			paheEpisodes = eps;
			if (eps.length === 0) {
				paheError = 'AnimePahe matched, but no episodes were returned.';
			}
			return { match, episodes: eps };
		} catch (e) {
			if (req !== loadRequest) return null;
			paheError = e instanceof Error ? e.message : 'Failed to load AnimePahe data.';
			return null;
		} finally {
			if (req === loadRequest) paheLoading = false;
		}
	}

	async function resolveEpisodeStream(epNumber: number, match = paheMatch, eps = paheEpisodes) {
		const req = ++resolveRequest;
		activeStreamUrl = '';
		activeQuality = '';
		activeAudio = '';
		streamError = '';
		savedStartTime = loadProgress(media.id, epNumber);

		if (manualSourceUrl.trim()) {
			return;
		}
		if (!match) return;

		const ep = eps.find((e) => e.number === epNumber);
		if (!ep) {
			streamError = `Episode ${epNumber} is not available on AnimePahe yet.`;
			return;
		}

		streamLoading = true;
		try {
			const resolved = await resolveAnimePaheStream(match.session, ep.session);
			if (req !== resolveRequest) return;
			if (!resolved) {
				streamError = 'Could not resolve a playable stream for this episode.';
				return;
			}
			activeStreamUrl = resolved.streamUrl;
			activeQuality = resolved.quality || '';
			activeAudio = resolved.audio || '';
		} catch (e) {
			if (req !== resolveRequest) return;
			streamError = e instanceof Error ? e.message : 'Failed to resolve stream.';
		} finally {
			if (req === resolveRequest) streamLoading = false;
		}
	}

	onMount(() => {
		watchlist = loadWatchlist();
	});

	$effect(() => {
		const m = media;
		selectedEpisode = 1;
		playerMode = 'native';
		manualSourceUrl = '';
		manualInput = '';
		savedStartTime = loadProgress(m.id, 1);
		recordEpisode(m, 1);
		void (async () => {
			const loaded = await loadAnimePaheFor(m);
			if (loaded) {
				await resolveEpisodeStream(1, loaded.match, loaded.episodes);
			}
		})();
	});

	function selectEpisode(ep: number) {
		if (ep === selectedEpisode) return;
		selectedEpisode = ep;
		playerMode = 'native';
		recordEpisode(media, ep);
		void resolveEpisodeStream(ep);
		pushToast(`Episode ${ep}`, paheMatch ? 'Resolving stream...' : 'Episode selected');
	}

	function applyManualSource(e: SubmitEvent) {
		e.preventDefault();
		const trimmed = manualInput.trim();
		manualSourceUrl = trimmed;
		activeStreamUrl = '';
		activeQuality = '';
		activeAudio = '';
		streamError = '';
		savedStartTime = 0;
		playerMode = 'native';
		pushToast(trimmed ? 'Manual stream loaded' : 'Manual stream cleared', `Episode ${selectedEpisode}`);
		if (!trimmed) {
			void resolveEpisodeStream(selectedEpisode);
		}
	}

	function handleProgress(time: number, dur: number) {
		if (dur > 0) {
			saveProgress(media.id, selectedEpisode, time);
		}
	}

	function handleEpisodeEnded() {
		if (selectedEpisode < displayEpisodeCount) {
			const next = selectedEpisode + 1;
			selectEpisode(next);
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
			<img src="/nimeko-full.png" alt="Nimeko" class="brand-logo" />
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
		<section class="stack" style:--stack-gap="var(--space-4)">
			<div class="row" style="flex-wrap: wrap;">
				<HoloTabs items={playerModeTabs} bind:value={playerMode} />
				<div class="cluster" style:--cluster-gap="var(--space-2)">
					<HoloBadge variant={paheMatch ? 'prism' : 'mercury'}>
						{paheMatch ? `AnimePahe: ${paheMatch.title}` : paheLoading ? 'Matching AnimePahe...' : 'AnimePahe not linked'}
					</HoloBadge>
					<HoloBadge variant="mercury">
						{playerMode === 'trailer' ? 'Official Trailer' : `EP ${selectedEpisode} · ${playerBadge}`}
					</HoloBadge>
				</div>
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
						{:else if playerSrc}
							<VideoPlayer
								src={playerSrc}
								poster={activePoster}
								title={`${title} — Episode ${selectedEpisode}`}
								badge={playerBadge}
								startTime={savedStartTime}
								onprogress={handleProgress}
								onended={handleEpisodeEnded}
							/>
						{:else}
							<div class="player-empty stack" style:--stack-gap="var(--space-3)">
								{#if streamLoading || paheLoading}
									<p class="type-md fw-semibold">Resolving stream...</p>
									<p class="type-sm muted">Matching AnimePahe and extracting the HLS source for this episode.</p>
								{:else}
									<p class="type-md fw-semibold">No playable stream loaded</p>
									<p class="type-sm muted">
										{streamError || paheError || 'Select an episode or paste a manual .m3u8 / .mp4 URL below.'}
									</p>
								{/if}
							</div>
						{/if}
					</div>

					{#if streamError && playerSrc === ''}
						<p class="type-xs subtle">{streamError}</p>
					{/if}
					{#if paheError}
						<p class="type-xs subtle">{paheError}</p>
					{/if}

					<form class="source-bar" onsubmit={applyManualSource}>
						<div class="source-input">
							<HoloInput
								placeholder="Optional: paste a direct .m3u8 / .mp4 URL to override this episode..."
								bind:value={manualInput}
								aria-label="Manual stream URL"
							/>
						</div>
						<HoloButton type="submit" variant="chrome" size="md">Load URL</HoloButton>
						{#if manualSourceUrl}
							<HoloButton
								variant="ghost"
								size="md"
								onclick={() => {
									manualInput = '';
									manualSourceUrl = '';
									void resolveEpisodeStream(selectedEpisode);
								}}
							>
								Use AnimePahe
							</HoloButton>
						{/if}
					</form>
				</div>

				<aside class="episode-panel stack" style:--stack-gap="var(--space-3)">
					<div class="row">
						<span class="type-xs mono subtle">EPISODES</span>
						<span class="type-xs mono subtle">
							{paheEpisodes.length > 0 ? `${paheEpisodes.length} FROM ANIMEPAHE` : `${displayEpisodeCount} LISTED`}
						</span>
					</div>

					<div class="episode-grid">
						{#each episodes as ep (ep.number)}
							<button
								type="button"
								class="ep-btn mono"
								data-active={selectedEpisode === ep.number ? '' : undefined}
								onclick={() => selectEpisode(ep.number)}
								title={ep.label}
							>
								{String(ep.number).padStart(2, '0')}
							</button>
						{/each}
					</div>

					{#if paheMatch}
						<p class="type-xs subtle">Source: AnimePahe (auto-matched). Click an episode to resolve and play.</p>
					{/if}
				</aside>
			</div>
		</section>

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
						<span class="type-xs mono subtle">OFFICIAL LINKS</span>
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
						<a href={ep.url} target="_blank" rel="noopener noreferrer" class="stream-ep-card">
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

	.brand-logo {
		height: 2.25rem;
		width: auto;
		display: block;
		object-fit: contain;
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

	.player-empty {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		padding: var(--space-8);
		background: linear-gradient(180deg, oklch(0.14 0 0), oklch(0.08 0 0));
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
