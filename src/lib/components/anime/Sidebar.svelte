<script lang="ts">
	export interface SidebarItem {
		id: string;
		label: string;
		icon: 'discover' | 'browse' | 'mylist' | 'lab' | 'settings';
		href?: string;
	}

	interface Props {
		items: SidebarItem[];
		activeId: string;
		onSelect?: (id: string) => void;
		onOpenCommand?: () => void;
	}

	let { items, activeId, onSelect, onOpenCommand }: Props = $props();
</script>

<header data-slot="nimeko-topbar" class="topbar-nav">
	<div class="topbar-inner">
		<div class="topbar-left">
			<a href="/" class="brand" aria-label="Nimeko home">
				<img src="/nimeko.png" alt="Nimeko" class="brand-icon" />
			</a>

			<nav class="icon-nav" aria-label="Primary navigation">
				{#each items as item (item.id)}
					{@const active = activeId === item.id}
					{#if item.href}
						<a
							href={item.href}
							class="icon-nav-item"
							data-active={active ? '' : undefined}
							aria-label={item.label}
						>
							<span class="nav-svg" aria-hidden="true">
								{#if item.icon === 'discover'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
										<path d="M14 2v6h6" />
										<path d="m10 13-2 2 2 2M14 13l2 2-2 2" />
									</svg>
								{:else if item.icon === 'browse'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<circle cx="12" cy="12" r="10" />
										<path d="M2 12h20" />
										<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
									</svg>
								{:else if item.icon === 'mylist'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
									</svg>
								{:else if item.icon === 'lab'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<polyline points="16 18 22 12 16 6" />
										<polyline points="8 6 2 12 8 18" />
									</svg>
								{:else}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<circle cx="12" cy="12" r="3" />
										<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
									</svg>
								{/if}
							</span>
							<span class="nav-label">{item.label}</span>
						</a>
					{:else}
						<button
							type="button"
							class="icon-nav-item"
							data-active={active ? '' : undefined}
							aria-label={item.label}
							onclick={() => onSelect?.(item.id)}
						>
							<span class="nav-svg" aria-hidden="true">
								{#if item.icon === 'discover'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
										<path d="M14 2v6h6" />
										<path d="m10 13-2 2 2 2M14 13l2 2-2 2" />
									</svg>
								{:else if item.icon === 'browse'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<circle cx="12" cy="12" r="10" />
										<path d="M2 12h20" />
										<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
									</svg>
								{:else if item.icon === 'mylist'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
									</svg>
								{:else if item.icon === 'lab'}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<polyline points="16 18 22 12 16 6" />
										<polyline points="8 6 2 12 8 18" />
									</svg>
								{:else}
									<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
										<circle cx="12" cy="12" r="3" />
										<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
									</svg>
								{/if}
							</span>
							<span class="nav-label">{item.label}</span>
						</button>
					{/if}
				{/each}
			</nav>
		</div>

		{#if onOpenCommand}
			<button type="button" class="cmd-btn" onclick={onOpenCommand} aria-label="Search">
				<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="11" cy="11" r="8" />
					<path d="m21 21-4.3-4.3" />
				</svg>
				<span class="cmd-kbd mono">⌘K</span>
			</button>
		{/if}
	</div>
</header>

<style>
	.topbar-nav {
		position: sticky;
		top: 0;
		z-index: 30;
		width: 100%;
		background: rgba(17, 17, 17, 0.88);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
	}

	.topbar-inner {
		width: min(100% - 2 * var(--space-5), var(--container-max));
		margin-inline: auto;
		height: 3.5rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
	}

	.topbar-left {
		display: flex;
		align-items: center;
		gap: 1.5rem;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		text-decoration: none;
		flex-shrink: 0;
	}

	.brand-icon {
		width: 1.75rem;
		height: 1.75rem;
		object-fit: contain;
	}

	.icon-nav {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.icon-nav-item {
		position: relative;
		display: inline-flex;
		align-items: center;
		height: 2.35rem;
		padding-inline: 0.45rem;
		border: 0;
		background: transparent;
		text-decoration: none;
		color: #8c8c8c;
		font-size: 0.86rem;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		transition:
			color 200ms var(--ease-mercury),
			padding 240ms var(--ease-mercury);
	}

	.nav-svg {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	/* Hover-reveal label matching screenshot */
	.nav-label {
		display: inline-block;
		max-width: 0;
		opacity: 0;
		margin-left: 0;
		overflow: hidden;
		white-space: nowrap;
		color: #ebebeb;
		transition:
			max-width 280ms var(--ease-mercury),
			opacity 220ms var(--ease-mercury),
			margin-left 240ms var(--ease-mercury);
	}

	.icon-nav-item:hover {
		color: #ebebeb;
	}

	.icon-nav-item:hover .nav-label,
	.icon-nav-item:focus-visible .nav-label {
		max-width: 7rem;
		opacity: 1;
		margin-left: 0.5rem;
	}

	/* Active icon + crisp white bottom underline */
	.icon-nav-item[data-active] {
		color: #f0f0f0;
	}

	.icon-nav-item::after {
		content: '';
		position: absolute;
		left: 0.35rem;
		right: 0.35rem;
		bottom: 0;
		height: 2px;
		border-radius: 1px;
		background: #f0f0f0;
		transform: scaleX(0);
		transform-origin: center;
		transition: transform 220ms var(--ease-mercury);
	}

	.icon-nav-item[data-active]::after {
		transform: scaleX(1);
	}

	.cmd-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		height: 2rem;
		padding-inline: 0.6rem;
		border: 0;
		border-radius: var(--radius-control);
		background: rgba(24, 24, 24, 0.6);
		color: #8c8c8c;
		font-size: 0.78rem;
		transition:
			background var(--duration-fast) var(--ease-mercury),
			color var(--duration-fast) var(--ease-mercury);
	}

	.cmd-btn:hover {
		background: #181818;
		color: #ebebeb;
	}

	.cmd-kbd {
		font-size: 0.68rem;
		color: #8c8c8c;
	}
</style>
