<script lang="ts">
	import type { AnimeMedia } from '#lib/api/anilist.js';
	import AnimeCard from './AnimeCard.svelte';

	interface Props {
		title: string;
		eyebrow?: string;
		items: AnimeMedia[];
		layout?: 'grid' | 'row';
	}

	let { title, eyebrow, items, layout = 'grid' }: Props = $props();
</script>

{#if items.length > 0}
	<section data-slot="anime-shelf" class="ui-shelf stack" style:--stack-gap="var(--space-4)">
		<div class="row">
			<div class="stack" style:--stack-gap="0.15rem">
				{#if eyebrow}
					<span class="type-xs mono subtle">{eyebrow}</span>
				{/if}
				<h2 class="type-lg fw-bold">{title}</h2>
			</div>
			<span class="type-xs mono subtle">{items.length} TITLES</span>
		</div>

		{#if layout === 'row'}
			<div class="ui-shelf-row">
				{#each items as item (item.id)}
					<div class="ui-shelf-row-item">
						<AnimeCard media={item} />
					</div>
				{/each}
			</div>
		{:else}
			<div class="ui-shelf-grid">
				{#each items as item (item.id)}
					<AnimeCard media={item} />
				{/each}
			</div>
		{/if}
	</section>
{/if}

<style>
	.ui-shelf-row {
		display: flex;
		gap: var(--space-3);
		overflow-x: auto;
		padding-bottom: var(--space-2);
		scroll-snap-type: x proximity;
		scrollbar-width: none;
	}

	.ui-shelf-row::-webkit-scrollbar {
		display: none;
	}

	.ui-shelf-row-item {
		flex: 0 0 clamp(9.5rem, 12.5vw, 11.75rem);
		scroll-snap-align: start;
	}

	.ui-shelf-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.75rem), 1fr));
		gap: var(--space-5) var(--space-3);
	}

	@media (min-width: 64rem) {
		.ui-shelf-grid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}

	@media (min-width: 82rem) {
		.ui-shelf-grid {
			grid-template-columns: repeat(7, minmax(0, 1fr));
		}
	}

	@media (min-width: 100rem) {
		.ui-shelf-grid {
			grid-template-columns: repeat(8, minmax(0, 1fr));
		}
	}
</style>
