<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		id: string;
		triggerLabel: string;
		children?: Snippet;
	}

	let { id, triggerLabel, children }: Props = $props();
</script>

<div data-slot="holo-popover-wrapper" class="ui-popover-wrap">
	<button type="button" popovertarget={id} class="ui-popover-trigger">
		<span>{triggerLabel}</span>
		<span class="type-xs subtle" aria-hidden="true">▾</span>
	</button>

	<div {id} popover="auto" data-slot="holo-popover" class="ui-popover-panel">
		{@render children?.()}
	</div>
</div>

<style>
	@keyframes popover-in {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.97);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	.ui-popover-wrap {
		position: relative;
		display: inline-block;
	}

	.ui-popover-trigger {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		height: 2.05rem;
		padding-inline: 0.85rem;
		border-radius: var(--radius-control);
		border: 0;
		font-size: 0.8125rem;
		font-weight: 550;
		color: var(--fg-primary);
		background: var(--bg-mercury-2);
		box-shadow: 0 8px 20px -12px oklch(0 0 0 / 0.2);
		transition:
			background var(--duration-fast) var(--ease-mercury),
			box-shadow var(--duration-med) var(--ease-mercury);
	}

	.ui-popover-trigger:hover {
		box-shadow: var(--shadow-glow-holo);
	}

	.ui-popover-panel {
		margin: auto;
		inset: unset;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: min(calc(100vw - 2rem), 22rem);
		padding: var(--space-5);
		border: 0;
		border-radius: var(--radius-lg);
		color: var(--fg-primary);
		background: color-mix(in oklab, var(--bg-mercury-2) 88%, transparent);
		backdrop-filter: blur(28px) saturate(165%);
		-webkit-backdrop-filter: blur(28px) saturate(165%);
		box-shadow: var(--shadow-floating);
	}

	.ui-popover-panel:popover-open {
		animation: popover-in 200ms var(--ease-mercury);
	}

	.ui-popover-panel::backdrop {
		background: color-mix(in oklab, var(--bg-void) 42%, transparent);
		backdrop-filter: blur(6px);
	}
</style>
