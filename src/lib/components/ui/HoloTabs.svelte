<script lang="ts">
	export interface HoloTabItem {
		id: string;
		label: string;
	}

	interface Props {
		items: HoloTabItem[];
		value?: string;
		onchange?: (id: string) => void;
	}

	let { items, value = $bindable(items[0]?.id ?? ''), onchange }: Props = $props();

	let tabButtons: Record<string, HTMLButtonElement | null> = {};
	let indicatorLeft = $state(0);
	let indicatorWidth = $state(0);
	let ready = $state(false);

	function measure() {
		const activeEl = tabButtons[value];
		if (!activeEl) return;
		indicatorLeft = activeEl.offsetLeft;
		indicatorWidth = activeEl.offsetWidth;
		ready = true;
	}

	$effect(() => {
		// Re-measure whenever value or items change
		void value;
		void items;
		measure();
	});

	function select(id: string) {
		value = id;
		onchange?.(id);
	}
</script>

<svelte:window onresize={measure} />

<div data-slot="holo-tabs" role="tablist" class="ui-holo-tabs">
	<span
		class="ui-holo-tab-indicator"
		data-ready={ready ? '' : undefined}
		style:transform={`translateX(${indicatorLeft}px)`}
		style:width={`${indicatorWidth}px`}
		aria-hidden="true"
	></span>

	{#each items as item (item.id)}
		{@const active = value === item.id}
		<button
			bind:this={tabButtons[item.id]}
			type="button"
			role="tab"
			aria-selected={active}
			data-state={active ? 'active' : 'inactive'}
			class="ui-holo-tab"
			onclick={() => select(item.id)}
		>
			{item.label}
		</button>
	{/each}
</div>

<style>
	.ui-holo-tabs {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0.22rem;
		border-radius: var(--radius-md);
		background: oklch(0.905 0 0 / 0.92);
		border: 0;
		box-shadow: inset 0 2px 8px oklch(0 0 0 / 0.07);
	}

	.ui-holo-tab-indicator {
		position: absolute;
		top: 0.22rem;
		bottom: 0.22rem;
		left: 0;
		border-radius: var(--radius-control);
		background: linear-gradient(180deg, oklch(1 0 0), oklch(0.965 0 0));
		box-shadow:
			0 6px 16px -8px oklch(0 0 0 / 0.2),
			0 4px 14px -8px color-mix(in oklab, var(--accent) 45%, transparent);
		pointer-events: none;
		opacity: 0;
		transition:
			transform 340ms var(--ease-spring),
			width 340ms var(--ease-spring),
			opacity 160ms ease;
	}

	.ui-holo-tab-indicator[data-ready] {
		opacity: 1;
	}

	.ui-holo-tab {
		position: relative;
		z-index: 1;
		height: 2rem;
		padding-inline: 0.85rem;
		border-radius: var(--radius-control);
		border: 0;
		font-size: 0.8125rem;
		font-weight: 550;
		color: var(--fg-muted);
		transition: color var(--duration-fast) var(--ease-mercury);
	}

	.ui-holo-tab:hover,
	.ui-holo-tab[data-state='active'] {
		color: var(--fg-primary);
	}
</style>
