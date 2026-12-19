<script lang="ts">
	export interface SidebarItem {
		id: string;
		label: string;
		href?: string;
		badge?: string;
	}

	interface Props {
		items: SidebarItem[];
		activeId: string;
		watchlistCount?: number;
		onSelect?: (id: string) => void;
		onOpenCommand?: () => void;
	}

	let {
		items,
		activeId,
		watchlistCount = 0,
		onSelect,
		onOpenCommand
	}: Props = $props();
</script>

<aside data-slot="nimeko-sidebar" class="sidebar">
	<div class="sidebar-top">
		<a href="/" class="brand" aria-label="Nimeko home">
			<img src="/nimeko.png" alt="Nimeko" class="brand-icon" />
			<span class="fw-bold type-md brand-name">Nimeko</span>
		</a>

		{#if onOpenCommand}
			<button type="button" class="cmd-trigger" onclick={onOpenCommand}>
				<span>Search</span>
				<kbd class="cmd-kbd mono">⌘K</kbd>
			</button>
		{/if}

		<nav class="nav-list" aria-label="Primary navigation">
			{#each items as item (item.id)}
				{@const active = activeId === item.id}
				{#if item.href}
					<a
						href={item.href}
						class="nav-item"
						data-active={active ? '' : undefined}
					>
						<span>{item.label}</span>
						{#if item.badge}
							<span class="nav-badge mono">{item.badge}</span>
						{/if}
					</a>
				{:else}
					<button
						type="button"
						class="nav-item"
						data-active={active ? '' : undefined}
						onclick={() => onSelect?.(item.id)}
					>
						<span>{item.label}</span>
						{#if item.id === 'mylist' && watchlistCount > 0}
							<span class="nav-badge mono">{watchlistCount}</span>
						{:else if item.badge}
							<span class="nav-badge mono">{item.badge}</span>
						{/if}
					</button>
				{/if}
			{/each}
		</nav>
	</div>

	<div class="sidebar-bottom">
		<a href="/lab" class="nav-item" data-active={activeId === 'lab' ? '' : undefined}>
			<span>Iridcury Lab</span>
		</a>
	</div>
</aside>

<style>
	.sidebar {
		position: sticky;
		top: 0;
		height: 100dvh;
		width: 15.5rem;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 1.25rem 0.9rem;
		background: #111111;
		border-right: 1px solid rgba(255, 255, 255, 0.03);
		color: #ebebeb;
	}

	.sidebar-top {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		padding-inline: 0.5rem;
		text-decoration: none;
		color: #f0f0f0;
	}

	.brand-icon {
		width: 1.95rem;
		height: 1.95rem;
		object-fit: contain;
		flex-shrink: 0;
	}

	.brand-name {
		letter-spacing: -0.02em;
	}

	.cmd-trigger {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 2.3rem;
		padding-inline: 0.7rem;
		border-radius: var(--radius-control);
		border: 0;
		background: rgba(24, 24, 24, 0.6);
		color: #8c8c8c;
		font-size: 0.82rem;
		transition:
			background var(--duration-fast) var(--ease-mercury),
			color var(--duration-fast) var(--ease-mercury);
	}

	.cmd-trigger:hover {
		background: #181818;
		color: #ebebeb;
	}

	.cmd-kbd {
		font-size: 0.68rem;
		padding: 0.14rem 0.36rem;
		border-radius: var(--radius-xs);
		background: #111111;
		color: #8c8c8c;
	}

	.nav-list {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.nav-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		height: 2.35rem;
		padding-inline: 0.75rem;
		border-radius: var(--radius-control);
		border: 0;
		text-align: left;
		text-decoration: none;
		font-size: 0.86rem;
		font-weight: 500;
		color: #8c8c8c;
		background: transparent;
		transition:
			background var(--duration-fast) var(--ease-mercury),
			color var(--duration-fast) var(--ease-mercury);
	}

	.nav-item:hover {
		background: rgba(24, 24, 24, 0.6);
		color: #ebebeb;
	}

	.nav-item[data-active] {
		background: #181818;
		color: #f0f0f0;
		font-weight: 550;
	}

	.nav-badge {
		font-size: 0.68rem;
		padding: 0.12rem 0.42rem;
		border-radius: var(--radius-xs);
		background: #111111;
		color: #ebebeb;
	}

	.sidebar-bottom {
		padding-top: 0.75rem;
	}

	@media (max-width: 56rem) {
		.sidebar {
			position: relative;
			width: 100%;
			height: auto;
			flex-direction: row;
			align-items: center;
			padding: 0.75rem 1rem;
			border-right: 0;
		}

		.sidebar-top {
			flex-direction: row;
			align-items: center;
			flex-wrap: wrap;
			gap: 0.75rem;
			width: 100%;
		}

		.nav-list {
			flex-direction: row;
			flex-wrap: wrap;
		}

		.nav-item {
			width: auto;
			height: 2.1rem;
		}

		.cmd-trigger,
		.sidebar-bottom {
			display: none;
		}
	}
</style>
