<script lang="ts">
	interface Props {
		checked?: boolean;
		label?: string;
		disabled?: boolean;
	}

	let { checked = $bindable(false), label, disabled = false }: Props = $props();
</script>

<label data-slot="holo-switch" class="ui-holo-switch" data-disabled={disabled ? '' : undefined}>
	<button
		type="button"
		role="switch"
		aria-checked={checked}
		aria-label={label ?? 'Toggle switch'}
		{disabled}
		data-state={checked ? 'checked' : 'unchecked'}
		class="ui-holo-switch-track"
		onclick={() => (checked = !checked)}
	>
		<span class="ui-holo-switch-thumb" aria-hidden="true"></span>
	</button>
	{#if label}
		<span class="type-sm muted">{label}</span>
	{/if}
</label>

<style>
	.ui-holo-switch {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		cursor: pointer;
		user-select: none;
	}

	.ui-holo-switch[data-disabled] {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.ui-holo-switch-track {
		position: relative;
		width: 2.7rem;
		height: 1.5rem;
		padding: 0.2rem;
		border-radius: var(--radius-xs);
		background: oklch(0.86 0 0);
		border: 0;
		box-shadow: inset 0 2px 6px oklch(0 0 0 / 0.12);
		transition:
			background var(--duration-med) var(--ease-mercury),
			box-shadow var(--duration-med) var(--ease-mercury);
	}

	.ui-holo-switch-track[data-state='checked'] {
		background: linear-gradient(120deg, var(--accent), var(--accent-bright));
		box-shadow: 0 0 20px -4px color-mix(in oklab, var(--accent) 55%, transparent);
	}

	.ui-holo-switch-thumb {
		display: block;
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 0.16rem;
		background: linear-gradient(180deg, oklch(1 0 0) 0%, oklch(0.92 0 0) 100%);
		box-shadow: 0 2px 5px oklch(0 0 0 / 0.22);
		transform: translateX(0);
		transition: transform var(--duration-med) var(--ease-spring);
	}

	.ui-holo-switch-track[data-state='checked'] .ui-holo-switch-thumb {
		transform: translateX(1.18rem);
	}
</style>
