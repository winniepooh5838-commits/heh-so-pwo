<script lang="ts">
	export interface CommandItem {
		id: string;
		label: string;
		group: string;
		shortcut?: string;
		action: () => void;
	}

	interface Props {
		open?: boolean;
		items: CommandItem[];
	}

	let { open = $bindable(false), items }: Props = $props();

	let query = $state('');
	let selectedIndex = $state(0);
	let inputEl = $state<HTMLInputElement | undefined>(undefined);

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return items;
		return items.filter(
			(item) =>
				item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
		);
	});

	$effect(() => {
		if (open) {
			query = '';
			selectedIndex = 0;
			requestAnimationFrame(() => inputEl?.focus());
		}
	});

	$effect(() => {
		if (selectedIndex >= filtered.length) {
			selectedIndex = Math.max(0, filtered.length - 1);
		}
	});

	function handleWindowKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			open = !open;
			return;
		}
		if (!open) return;

		if (e.key === 'Escape') {
			e.preventDefault();
			open = false;
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			selectedIndex = filtered.length ? (selectedIndex + 1) % filtered.length : 0;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			selectedIndex = filtered.length
				? (selectedIndex - 1 + filtered.length) % filtered.length
				: 0;
		} else if (e.key === 'Enter' && filtered[selectedIndex]) {
			e.preventDefault();
			runItem(filtered[selectedIndex]);
		}
	}

	function runItem(item: CommandItem) {
		item.action();
		open = false;
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if open}
	<div
		data-slot="holo-command-backdrop"
		class="ui-cmd-backdrop"
		role="presentation"
		onclick={() => (open = false)}
	>
		<div
			data-slot="holo-command"
			class="ui-cmd-dialog"
			role="dialog"
			aria-modal="true"
			aria-label="Command palette"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
		>
			<div class="ui-cmd-header">
				<input
					bind:this={inputEl}
					bind:value={query}
					type="text"
					placeholder="Type a command, style, or accent..."
					class="ui-cmd-input"
				/>
				<kbd class="ui-cmd-kbd mono">ESC</kbd>
			</div>

			<div class="ui-cmd-list" role="listbox">
				{#if filtered.length === 0}
					<p class="ui-cmd-empty type-sm subtle">No matching commands.</p>
				{:else}
					{#each filtered as item, i (item.id)}
						<button
							type="button"
							role="option"
							aria-selected={i === selectedIndex}
							data-selected={i === selectedIndex ? '' : undefined}
							class="ui-cmd-item"
							onmouseenter={() => (selectedIndex = i)}
							onclick={() => runItem(item)}
						>
							<span class="ui-cmd-item-main">
								<span class="type-xs mono subtle">{item.group}</span>
								<span class="type-sm fw-medium">{item.label}</span>
							</span>
							{#if item.shortcut}
								<kbd class="ui-cmd-kbd mono">{item.shortcut}</kbd>
							{/if}
						</button>
					{/each}
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	@keyframes cmd-in {
		from {
			opacity: 0;
			transform: translateY(-10px) scale(0.98);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	.ui-cmd-backdrop {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: start center;
		padding-top: min(16vh, 8rem);
		padding-inline: var(--space-4);
		background: color-mix(in oklab, var(--bg-void) 55%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}

	.ui-cmd-dialog {
		width: min(100%, 34rem);
		border-radius: var(--radius-lg);
		background: color-mix(in oklab, var(--bg-mercury-2) 86%, transparent);
		backdrop-filter: blur(28px) saturate(160%);
		-webkit-backdrop-filter: blur(28px) saturate(160%);
		box-shadow: var(--shadow-floating);
		overflow: hidden;
		animation: cmd-in 200ms var(--ease-mercury);
	}

	.ui-cmd-header {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-4) var(--space-5);
		background: color-mix(in oklab, var(--bg-obsidian) 55%, transparent);
	}

	.ui-cmd-input {
		flex: 1;
		border: 0;
		background: transparent;
		color: var(--fg-primary);
		font-size: 0.95rem;
		outline: none;
	}

	.ui-cmd-input::placeholder {
		color: var(--fg-muted);
	}

	.ui-cmd-list {
		max-height: 20rem;
		overflow-y: auto;
		padding: var(--space-2);
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.ui-cmd-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		width: 100%;
		padding: 0.65rem 0.85rem;
		border-radius: var(--radius-control);
		border: 0;
		text-align: left;
		color: var(--fg-primary);
		transition:
			background var(--duration-fast) var(--ease-mercury),
			transform var(--duration-fast) var(--ease-mercury);
	}

	.ui-cmd-item[data-selected] {
		background: color-mix(in oklab, var(--accent) 16%, var(--bg-obsidian));
	}

	.ui-cmd-item-main {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.ui-cmd-kbd {
		font-size: 0.68rem;
		padding: 0.18rem 0.42rem;
		border-radius: var(--radius-xs);
		background: var(--bg-obsidian);
		color: var(--fg-secondary);
	}

	.ui-cmd-empty {
		padding: var(--space-6);
		text-align: center;
	}
</style>
