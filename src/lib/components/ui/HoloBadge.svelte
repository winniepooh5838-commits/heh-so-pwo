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
		color: var(--fg-secondary);
		background: oklch(0.9 0 0 / 0.85);
		border: 0;
	}

	.ui-holo-badge[data-variant='prism'] {
		color: var(--fg-primary);
		background: linear-gradient(
			120deg,
			color-mix(in oklab, var(--accent) 16%, oklch(0.97 0 0)),
			oklch(0.93 0 0)
		);
		border: 0;
	}

	.ui-holo-badge[data-variant='chrome'] {
		color: oklch(0.99 0 0);
		background: linear-gradient(135deg, oklch(0.22 0 0), oklch(0.09 0 0));
		border: 0;
	}

	.ui-holo-badge[data-variant='live'] {
		color: var(--accent-deep);
		background: color-mix(in oklab, var(--accent) 14%, oklch(0.97 0 0));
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
