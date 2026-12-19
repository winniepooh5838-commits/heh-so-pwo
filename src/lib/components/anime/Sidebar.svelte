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
		watchlistCount?: number;
		searchValue?: string;
		onSearchInput?: (value: string) => void;
		onSelect?: (id: string) => void;
		onOpenCommand?: () => void;
	}

	let {
		items,
		activeId,
		watchlistCount = 0,
		searchValue = '',
		onSearchInput,
		onSelect,
		onOpenCommand
	}: Props = $props();

	let open = $state(false);

	function handleSelect(id: string) {
		open = false;
		onSelect?.(id);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) open = false;
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Closed State: Minimal Top Bar with Hamburger + Nimeko Brand -->
<header data-slot="nimeko-topbar" class="topbar">
	<div class="topbar-inner">
		<div class="topbar-left">
			<button
				type="button"
				class="hamburger-btn"
				aria-label="Open navigation menu"
				aria-expanded={open}
				onclick={() => (open = true)}
			>
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
					<path d="M4 7h16M4 12h16M4 17h16" />
				</svg>
			</button>

			<a href="/" class="brand" aria-label="Nimeko home">
				<img src="/nimeko.png" alt="Nimeko" class="brand-icon" />
				<span class="fw-bold type-md brand-wordmark">Nimeko</span>
			</a>
		</div>

		{#if onSearchInput}
			<div class="nav-search">
				<svg class="nav-search-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="11" cy="11" r="8" />
					<path d="m21 21-4.3-4.3" />
				</svg>
				<input
					type="search"
					value={searchValue}
					placeholder="Search Anime"
					aria-label="Search Anime"
					class="nav-search-input"
					oninput={(e) => onSearchInput?.((e.currentTarget as HTMLInputElement).value)}
				/>
				<kbd class="nav-search-kbd mono">⌘K</kbd>
			</div>
		{/if}

		{#if onOpenCommand}
			<button type="button" class="cmd-btn" onclick={onOpenCommand} aria-label="Command palette">
				<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="11" cy="11" r="8" />
					<path d="m21 21-4.3-4.3" />
				</svg>
			</button>
		{/if}
	</div>
</header>

<!-- Backdrop -->
<div
	class="drawer-backdrop"
	data-open={open ? '' : undefined}
	aria-hidden="true"
	onclick={() => (open = false)}
></div>

<!-- Slide-Out Sidebar Drawer -->
<aside
	data-slot="nimeko-sidebar"
	data-open={open ? '' : undefined}
	class="drawer"
	aria-label="Navigation menu"
>
	<div class="drawer-header">
		<a href="/" class="brand" onclick={() => (open = false)}>
			<img src="/nimeko.png" alt="Nimeko" class="brand-icon" />
			<span class="fw-bold type-md brand-wordmark">Nimeko</span>
		</a>

		<button
			type="button"
			class="close-btn"
			aria-label="Close navigation menu"
			onclick={() => (open = false)}
		>
			<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
				<path d="M18 6 6 18M6 6l12 12" />
			</svg>
		</button>
	</div>

	<nav class="drawer-nav">
		{#each items as item (item.id)}
			{@const active = activeId === item.id}
			{#if item.href}
				<a
					href={item.href}
					class="drawer-item"
					data-active={active ? '' : undefined}
					onclick={() => (open = false)}
				>
					<span class="item-icon" aria-hidden="true">
						{#if item.icon === 'discover'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
								<path d="M9 22V12h6v10" />
							</svg>
						{:else if item.icon === 'browse'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
								<polyline points="16 7 22 7 22 13" />
							</svg>
						{:else if item.icon === 'mylist'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
							</svg>
						{:else if item.icon === 'lab'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<polyline points="16 18 22 12 16 6" />
								<polyline points="8 6 2 12 8 18" />
							</svg>
						{:else}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<circle cx="12" cy="12" r="3" />
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
							</svg>
						{/if}
					</span>
					<span class="item-label">{item.label}</span>
				</a>
			{:else}
				<button
					type="button"
					class="drawer-item"
					data-active={active ? '' : undefined}
					onclick={() => handleSelect(item.id)}
				>
					<span class="item-icon" aria-hidden="true">
						{#if item.icon === 'discover'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
								<path d="M9 22V12h6v10" />
							</svg>
						{:else if item.icon === 'browse'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
								<polyline points="16 7 22 7 22 13" />
							</svg>
						{:else if item.icon === 'mylist'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
							</svg>
						{:else if item.icon === 'lab'}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<polyline points="16 18 22 12 16 6" />
								<polyline points="8 6 2 12 8 18" />
							</svg>
						{:else}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
								<circle cx="12" cy="12" r="3" />
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
							</svg>
						{/if}
					</span>
					<span class="item-label">{item.label}</span>
					{#if item.id === 'mylist' && watchlistCount > 0}
						<span class="item-badge mono">{watchlistCount}</span>
					{/if}
				</button>
			{/if}
		{/each}
	</nav>

	<div class="drawer-footer">
		<div class="footer-meta type-xs subtle">
			<span>AniList</span>
			<span>·</span>
			<span>Nimeko</span>
		</div>

		<div class="footer-row">
			<div class="footer-profile">
				<img src="/nimeko.png" alt="" class="footer-avatar" />
				<span class="type-sm fw-semibold">Iridcury</span>
			</div>

			{#if onOpenCommand}
				<button
					type="button"
					class="close-btn"
					aria-label="Open settings and command palette"
					onclick={() => {
						open = false;
						onOpenCommand?.();
					}}
				>
					<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<circle cx="12" cy="12" r="3" />
						<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
					</svg>
				</button>
			{/if}
		</div>
	</div>
</aside>

<style>
	.topbar {
		position: sticky;
		top: 0;
		z-index: 30;
		width: 100%;
		background: rgba(10, 10, 10, 0.88);
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
	}

	.topbar-inner {
		width: 100%;
		height: 3.6rem;
		padding-inline: 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-4);
	}

	.nav-search {
		position: relative;
		flex: 1;
		max-width: 24rem;
		display: flex;
		align-items: center;
		height: 2.3rem;
		padding-inline: 0.75rem;
		gap: 0.55rem;
		border-radius: 0.5rem;
		background: #141414;
		box-shadow: 0 8px 20px -12px rgba(0, 0, 0, 0.7);
		transition: background 160ms ease;
	}

	.nav-search:focus-within {
		background: #181818;
	}

	.nav-search-icon {
		color: #8c8c8c;
		flex-shrink: 0;
	}

	.nav-search-input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		color: #f0f0f0;
		font-size: 0.84rem;
		outline: none;
	}

	.nav-search-input::placeholder {
		color: #8c8c8c;
	}

	.nav-search-kbd {
		font-size: 0.68rem;
		color: #8c8c8c;
		flex-shrink: 0;
	}

	@media (max-width: 44rem) {
		.nav-search {
			display: none;
		}
	}

	.topbar-left {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}

	.hamburger-btn {
		width: 2.35rem;
		height: 2.35rem;
		display: grid;
		place-items: center;
		border-radius: 0.5rem;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: #141414;
		color: #ebebeb;
		cursor: pointer;
		transition:
			background 160ms ease,
			border-color 160ms ease;
	}

	.hamburger-btn:hover {
		background: #181818;
		border-color: rgba(255, 255, 255, 0.14);
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		text-decoration: none;
		color: #f0f0f0;
	}

	.brand-icon {
		width: 1.85rem;
		height: 1.85rem;
		object-fit: contain;
	}

	.brand-wordmark {
		letter-spacing: -0.025em;
	}

	.cmd-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		height: 2.15rem;
		padding-inline: 0.65rem;
		border: 0;
		border-radius: 0.5rem;
		background: rgba(24, 24, 24, 0.6);
		color: #8c8c8c;
		font-size: 0.78rem;
		transition:
			background 160ms ease,
			color 160ms ease;
	}

	.cmd-btn:hover {
		background: #181818;
		color: #ebebeb;
	}

	.cmd-kbd {
		font-size: 0.68rem;
	}

	/* Backdrop */
	.drawer-backdrop {
		position: fixed;
		inset: 0;
		z-index: 45;
		background: rgba(0, 0, 0, 0.58);
		backdrop-filter: blur(4px);
		-webkit-backdrop-filter: blur(4px);
		opacity: 0;
		pointer-events: none;
		transition: opacity 260ms cubic-bezier(0.22, 1, 0.36, 1) !important;
	}

	.drawer-backdrop[data-open] {
		opacity: 1;
		pointer-events: auto;
	}

	/* Slide-out Drawer */
	.drawer {
		position: fixed;
		top: 0;
		left: 0;
		bottom: 0;
		z-index: 50;
		width: min(86vw, 17.5rem);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		background: #111111;
		border-right: 1px solid rgba(255, 255, 255, 0.03);
		color: #ebebeb;
		transform: translateX(-100%);
		transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1) !important;
	}

	.drawer[data-open] {
		transform: translateX(0);
	}

	.drawer-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1rem 0.9rem;
		border-bottom: 1px solid rgba(255, 255, 255, 0.04);
	}

	.close-btn {
		width: 2.15rem;
		height: 2.15rem;
		border-radius: 9999px;
		border: 1px solid rgba(255, 255, 255, 0.08);
		background: #161616;
		color: #ebebeb;
		display: grid;
		place-items: center;
		cursor: pointer;
		transition: background 160ms ease;
	}

	.close-btn:hover {
		background: #1e1e1e;
	}

	.drawer-nav {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		padding: 0.9rem 0.75rem;
		overflow-y: auto;
	}

	.drawer-item {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.85rem;
		width: 100%;
		height: 2.95rem;
		padding-inline: 1rem;
		border-radius: 0.65rem;
		border: 0;
		background: transparent;
		text-align: left;
		text-decoration: none;
		color: #ebebeb;
		font-size: 0.92rem;
		font-weight: 550;
		cursor: pointer;
		transition:
			background 160ms ease,
			color 160ms ease;
	}

	.drawer-item:hover {
		background: rgba(24, 24, 24, 0.6);
		color: #f0f0f0;
	}

	.drawer-item[data-active] {
		background: color-mix(in oklab, var(--accent) 14%, #181818);
		color: var(--accent-bright);
	}

	.drawer-item[data-active]::after {
		content: '';
		position: absolute;
		top: 0.45rem;
		bottom: 0.45rem;
		right: 0;
		width: 2.5px;
		border-radius: 2px;
		background: var(--accent-bright);
	}

	.item-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: #8c8c8c;
	}

	.drawer-item:hover .item-icon {
		color: #ebebeb;
	}

	.drawer-item[data-active] .item-icon {
		color: var(--accent-bright);
	}

	.item-label {
		flex: 1;
	}

	.item-badge {
		font-size: 0.7rem;
		padding: 0.14rem 0.45rem;
		border-radius: var(--radius-xs);
		background: #111111;
		color: #ebebeb;
	}

	.drawer-footer {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.9rem 1rem 1.05rem;
		border-top: 1px solid rgba(255, 255, 255, 0.04);
	}

	.footer-meta {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		color: #8c8c8c;
	}

	.footer-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.footer-profile {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		color: #f0f0f0;
	}

	.footer-avatar {
		width: 1.65rem;
		height: 1.65rem;
		object-fit: contain;
	}
</style>
