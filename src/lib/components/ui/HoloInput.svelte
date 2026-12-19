<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends HTMLInputAttributes {
		label?: string;
		hint?: string;
		value?: string;
	}

	let {
		label,
		hint,
		value = $bindable(''),
		id,
		class: className = '',
		...rest
	}: Props = $props();

	const fallbackId = `holo-input-${Math.random().toString(36).slice(2, 8)}`;
	const inputId = $derived(id ?? fallbackId);
</script>

<div data-slot="holo-input" class="ui-holo-field {className}">
	{#if label}
		<label for={inputId} class="ui-holo-label type-xs fw-medium muted">{label}</label>
	{/if}
	<div class="ui-holo-input-shell">
		<input id={inputId} bind:value class="ui-holo-input-control" {...rest} />
	</div>
	{#if hint}
		<p class="type-xs subtle">{hint}</p>
	{/if}
</div>

<style>
	.ui-holo-field {
		display: flex;
		flex-direction: column;
		gap: 0.42rem;
	}

	.ui-holo-input-shell {
		position: relative;
		border-radius: var(--radius-control);
		background: oklch(0.99 0 0);
		box-shadow:
			0 12px 26px -14px oklch(0.15 0.02 var(--accent-hue) / 0.2),
			0 2px 6px -2px oklch(0 0 0 / 0.08);
		transition:
			background var(--duration-med) var(--ease-mercury),
			box-shadow var(--duration-med) var(--ease-mercury),
			transform var(--duration-fast) var(--ease-mercury);
	}

	.ui-holo-input-shell:focus-within {
		background: oklch(1 0 0);
		box-shadow:
			0 16px 34px -12px color-mix(in oklab, var(--accent) 42%, transparent),
			0 4px 12px -4px oklch(0 0 0 / 0.1);
		transform: translateY(-1px);
	}

	.ui-holo-input-control {
		width: 100%;
		height: 2.5rem;
		padding-inline: var(--space-3);
		border-radius: var(--radius-control);
		border: 0;
		background: transparent;
		color: var(--fg-primary);
		font-size: 0.875rem;
		outline: none;
	}

	.ui-holo-input-control::placeholder {
		color: var(--fg-muted);
	}
</style>
