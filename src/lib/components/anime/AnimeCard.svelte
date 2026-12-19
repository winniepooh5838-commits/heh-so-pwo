<script lang="ts">
	import { getDisplayTitle, type AnimeMedia } from '#lib/api/anilist.js';
	import { mercury } from '#lib/actions/mercury.js';
	import HoloBadge from '#lib/components/ui/HoloBadge.svelte';

	interface Props {
		media: AnimeMedia;
		subtitle?: string;
		compact?: boolean;
	}

	let { media, subtitle, compact = false }: Props = $props();

	const title = $derived(getDisplayTitle(media));
	const metaLine = $derived(
		subtitle ??
			[
				media.format ?? 'TV',
				media.seasonYear ?? '',
				media.episodes ? `${media.episodes} ep` : ''
			]
				.filter(Boolean)
				.join(' · ')
	);
</script>

<a
	href={`/anime/${media.id}`}
	data-slot="anime-card"
	data-compact={compact ? '' : undefined}
	use:mercury={{ tilt: false }}
	class="ui-anime-card"
>
	<div class="ui-anime-poster">
		<img
			src={media.coverImage.extraLarge || media.coverImage.large}
			alt={title}
			loading="lazy"
			class="ui-anime-img"
		/>
		<span class="ui-anime-sheen" aria-hidden="true"></span>

		{#if media.averageScore}
			<div class="ui-anime-score">
				<HoloBadge variant="chrome">{(media.averageScore / 10).toFixed(1)}</HoloBadge>
			</div>
		{/if}
	</div>

	<div class="ui-anime-info">
		<h3 class="ui-anime-title fw-semibold">{title}</h3>
		<p class="type-xs muted ui-anime-meta">{metaLine}</p>
	</div>
</a>

<style>
	.ui-anime-card {
		--mx: 50%;
		--my: 50%;
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		border: 0;
		outline: none;
		border-radius: var(--radius-md);
		color: var(--fg-primary);
		text-decoration: none;
		transition: transform var(--duration-med) var(--ease-mercury);
	}

	.ui-anime-card:hover {
		transform: translateY(-4px);
	}

	.ui-anime-poster {
		position: relative;
		aspect-ratio: 3 / 4.25;
		border-radius: var(--radius-md);
		overflow: hidden;
		background: var(--bg-obsidian);
	}

	.ui-anime-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 420ms var(--ease-mercury);
	}

	.ui-anime-card:hover .ui-anime-img {
		transform: scale(1.045);
	}

	.ui-anime-sheen {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(
			220px circle at var(--mx) var(--my),
			color-mix(in oklab, var(--accent-bright) 28%, oklch(1 0 0 / 0.25)) 0%,
			transparent 70%
		);
		mix-blend-mode: screen;
		opacity: 0;
		transition: opacity var(--duration-med) var(--ease-mercury);
	}

	.ui-anime-card:hover .ui-anime-sheen {
		opacity: 1;
	}

	.ui-anime-score {
		position: absolute;
		top: 0.55rem;
		left: 0.55rem;
		z-index: 2;
	}

	.ui-anime-info {
		display: flex;
		flex-direction: column;
		gap: 0.18rem;
		padding-inline: 0.1rem;
	}

	.ui-anime-title {
		font-size: 0.9rem;
		line-height: 1.3;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		transition: color var(--duration-fast) var(--ease-mercury);
	}

	.ui-anime-card:hover .ui-anime-title {
		color: var(--accent);
	}

	.ui-anime-meta {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
