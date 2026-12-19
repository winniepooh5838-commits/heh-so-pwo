<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	export type HoloBadgeVariant = 'mercury' | 'prism' | 'live' | 'chrome';

	interface Props extends HTMLAttributes<HTMLSpanElement> {
		variant?: HoloBadgeVariant;
		children?: Snippet;
	}

	let { variant = 'mercury', class: className = '', children, ...rest }: Props = $props();
</script>

<span data-slot="holo-badge" data-variant={variant} class="ui-holo-badge {className}" {...rest}>
	{#if variant === 'live'}
		<span class="ui-holo-badge-dot" aria-hidden="true"></span>
	{/if}
	{@render children?.()}
</span>

<style>
	.ui-holo-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		height: 1.5rem;
		padding-inline: 0.55rem;
		border-radius: var(--radius-xs);
		font-size: 0.72rem;
		font-weight: 550;
		letter-spacing: 0.02em;
		white-space: nowrap;
	}

	.ui-holo-badge[data-variant='mercury'] {
		color: #ebebeb;
		background: #181818;
		border: 0;
	}

	.ui-holo-badge[data-variant='prism'] {
		color: #f0f0f0;
		background: color-mix(in oklab, var(--accent) 24%, #181818);
		border: 0;
	}

	.ui-holo-badge[data-variant='chrome'] {
		color: #0a0a0a;
		background: #f0f0f0;
		border: 0;
	}

	.ui-holo-badge[data-variant='live'] {
		color: var(--accent-bright);
		background: color-mix(in oklab, var(--accent) 18%, #141414);
		border: 0;
	}

	.ui-holo-badge-dot {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 50%;
		background: var(--accent-bright);
		box-shadow: 0 0 10px var(--accent);
		animation: mercury-pulse 2.2s ease-in-out infinite;
	}
</style>
