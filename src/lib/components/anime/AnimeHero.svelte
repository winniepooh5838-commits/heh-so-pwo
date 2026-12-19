<script lang="ts">
	import { getDisplayTitle, stripHtml, type AnimeMedia } from '#lib/api/anilist.js';
	import HoloBadge from '#lib/components/ui/HoloBadge.svelte';
	import HoloButton from '#lib/components/ui/HoloButton.svelte';

	interface Props {
		media: AnimeMedia;
		inWatchlist: boolean;
		onToggleWatchlist: (media: AnimeMedia) => void;
		slideIndex?: number;
		slideTotal?: number;
		onPrev?: () => void;
		onNext?: () => void;
	}

	let {
		media,
		inWatchlist,
		onToggleWatchlist,
		slideIndex = 0,
		slideTotal = 0,
		onPrev,
		onNext
	}: Props = $props();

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

	<div class="ui-hero-top">
		<HoloBadge variant="live">Spotlight</HoloBadge>
		{#if slideTotal > 1 && onPrev && onNext}
			<div class="ui-hero-pager mono">
				<button type="button" class="pager-btn" aria-label="Previous spotlight" onclick={onPrev}>‹</button>
				<span>{slideIndex + 1} / {slideTotal}</span>
				<button type="button" class="pager-btn" aria-label="Next spotlight" onclick={onNext}>›</button>
			</div>
		{/if}
	</div>

	<div class="ui-hero-bottom">
		<div class="ui-hero-content stack" style:--stack-gap="var(--space-3)">
			<div class="cluster" style:--cluster-gap="var(--space-2)">
				{#if media.format}
					<HoloBadge variant="mercury">{media.format}</HoloBadge>
				{/if}
				{#if media.episodes}
					<HoloBadge variant="mercury">{media.episodes} EP</HoloBadge>
				{/if}
				{#if media.averageScore}
					<HoloBadge variant="chrome">{(media.averageScore / 10).toFixed(1)}</HoloBadge>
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
		</div>

		<div class="ui-hero-actions">
			<HoloButton
				variant={inWatchlist ? 'prism' : 'mercury'}
				size="md"
				onclick={() => onToggleWatchlist(media)}
			>
				{inWatchlist ? 'In My List' : '+ Details'}
			</HoloButton>
			<a href={`/anime/${media.id}`} class="ui-hero-link">
				<HoloButton variant="chrome" size="md">
					Watch Now
				</HoloButton>
			</a>
		</div>
	</div>
</section>

<style>
	.ui-hero {
		position: relative;
		overflow: hidden;
		border-radius: var(--radius-lg);
		background: var(--bg-obsidian);
		min-height: clamp(20rem, 42vh, 27rem);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}

	.ui-hero-top {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1.25rem;
	}

	.ui-hero-pager {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.72rem;
		padding: 0.25rem 0.5rem;
		border-radius: var(--radius-control);
		background: rgba(17, 17, 17, 0.72);
		backdrop-filter: blur(12px);
		color: #ebebeb;
	}

	.pager-btn {
		width: 1.35rem;
		height: 1.35rem;
		display: grid;
		place-items: center;
		border-radius: var(--radius-xs);
		color: #ebebeb;
		font-size: 1rem;
		line-height: 1;
	}

	.pager-btn:hover {
		background: rgba(255, 255, 255, 0.12);
	}

	.ui-hero-bottom {
		position: relative;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--space-4);
		padding: clamp(1.25rem, 3vw, 2.25rem);
	}

	.ui-hero-actions {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		flex-shrink: 0;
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
		max-width: 44rem;
	}

	.ui-hero-title {
		font-size: clamp(1.85rem, 3.6vw, 2.85rem);
		line-height: 1.06;
		letter-spacing: -0.03em;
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
