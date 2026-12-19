<script lang="ts">
	import { getDisplayTitle, stripHtml, type AnimeMedia } from '#lib/api/anilist.js';
	import HoloBadge from '#lib/components/ui/HoloBadge.svelte';
	import HoloButton from '#lib/components/ui/HoloButton.svelte';

	interface Props {
		media: AnimeMedia;
		inWatchlist: boolean;
		onToggleWatchlist: (media: AnimeMedia) => void;
	}

	let { media, inWatchlist, onToggleWatchlist }: Props = $props();

	const title = $derived(getDisplayTitle(media));
	const synopsis = $derived.by(() => {
		const clean = stripHtml(media.description);
		return clean.length > 220 ? clean.slice(0, 220).trimEnd() + '…' : clean;
	});
	const backdrop = $derived(media.bannerImage || media.coverImage.extraLarge);
	const studio = $derived(media.studios?.nodes?.[0]?.name ?? null);
</script>

<section data-slot="anime-hero" class="ui-hero">
	{#if backdrop}
		<div class="ui-hero-media" aria-hidden="true">
			<img src={backdrop} alt="" class="ui-hero-img" />
			<div class="ui-hero-fade"></div>
		</div>
	{/if}

	<div class="ui-hero-content stack" style:--stack-gap="var(--space-4)">
		<div class="cluster" style:--cluster-gap="var(--space-2)">
			<HoloBadge variant="live">Spotlight</HoloBadge>
			{#if media.averageScore}
				<HoloBadge variant="chrome">{(media.averageScore / 10).toFixed(1)} Score</HoloBadge>
			{/if}
			{#if media.episodes}
				<HoloBadge variant="mercury">{media.episodes} Episodes</HoloBadge>
			{/if}
			{#if studio}
				<HoloBadge variant="prism">{studio}</HoloBadge>
			{/if}
		</div>

		<h1 class="ui-hero-title fw-bold">
			{title}
		</h1>

		{#if synopsis}
			<p class="type-sm muted ui-hero-synopsis">{synopsis}</p>
		{/if}

		{#if media.genres.length}
			<div class="cluster" style:--cluster-gap="var(--space-2)">
				{#each media.genres.slice(0, 4) as genre (genre)}
					<span class="type-xs mono subtle">{genre.toUpperCase()}</span>
				{/each}
			</div>
		{/if}

		<div class="cluster" style:--cluster-gap="var(--space-3)" style="padding-top: 0.35rem;">
			<a href={`/anime/${media.id}`} class="ui-hero-link">
				<HoloButton variant="chrome" size="lg">
					{media.trailer?.site === 'youtube' ? 'Watch Trailer' : 'Open Series'}
				</HoloButton>
			</a>

			<HoloButton
				variant={inWatchlist ? 'prism' : 'mercury'}
				size="lg"
				onclick={() => onToggleWatchlist(media)}
			>
				{inWatchlist ? 'In My List' : '+ My List'}
			</HoloButton>
		</div>
	</div>
</section>

<style>
	.ui-hero {
		position: relative;
		overflow: hidden;
		border-radius: var(--radius-xl);
		background: var(--bg-obsidian);
		min-height: 25rem;
		display: flex;
		align-items: flex-end;
	}

	.ui-hero-media {
		position: absolute;
		inset: 0;
		z-index: 0;
	}

	.ui-hero-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 25%;
		filter: saturate(0.95);
	}

	.ui-hero-fade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(
				90deg,
				color-mix(in oklab, var(--bg-void) 96%, transparent) 0%,
				color-mix(in oklab, var(--bg-void) 86%, transparent) 42%,
				color-mix(in oklab, var(--bg-void) 26%, transparent) 100%
			),
			linear-gradient(
				0deg,
				color-mix(in oklab, var(--bg-void) 95%, transparent) 0%,
				transparent 56%
			);
	}

	.ui-hero-content {
		position: relative;
		z-index: 2;
		max-width: 40rem;
		padding: clamp(1.75rem, 4vw, 3rem);
	}

	.ui-hero-title {
		font-size: clamp(2rem, 4.4vw, 3.35rem);
		line-height: 1.04;
		letter-spacing: -0.035em;
	}

	.ui-hero-synopsis {
		max-width: 34rem;
		line-height: 1.6;
	}

	.ui-hero-link {
		display: inline-flex;
		text-decoration: none;
	}
</style>
