<script lang="ts">
	export interface SidebarItem {
		id: string;
		label: string;
		icon: 'search' | 'home' | 'browse' | 'trending' | 'mylist' | 'schedule' | 'lab' | 'settings';
		href?: string;
		external?: boolean;
		badge?: number;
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
		if (id === 'search' || id === 'settings') {
			onOpenCommand?.();
			return;
		}
		onSelect?.(id);
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) open = false;
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Collapsed State: Flush Left Hamburger + NIMEKO + Centered Search -->
<header data-slot="nimeko-topbar" class="topbar">
	<div class="topbar-left">
		<button
			type="button"
			class="hamburger-btn"
			aria-label="Open sidebar"
			aria-expanded={open}
			onclick={() => (open = true)}
		>
			<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
				<path d="M4 7h16M4 12h16M4 17h16" />
			</svg>
		</button>

		<a href="/" class="brand-link" aria-label="Nimeko home">
			<img src="/nimeko-full.png" alt="Nimeko" class="brand-logo" />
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
			<button
				type="button"
				class="nav-search-kbd mono"
				aria-label="Open command palette"
				onclick={() => onOpenCommand?.()}
			>
				⌘K
			</button>
		</div>
	{/if}

	<div class="topbar-right">
		<button
			type="button"
			class="right-btn"
			aria-label="Open command palette"
			onclick={() => onOpenCommand?.()}
		>
			<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<circle cx="11" cy="11" r="8" />
				<path d="m21 21-4.3-4.3" />
			</svg>
		</button>
	</div>
</header>

<!-- Backdrop -->
<div
	class="backdrop"
	data-open={open ? '' : undefined}
	aria-hidden="true"
	onclick={() => (open = false)}
></div>

<!-- Expanded State: 1:1 Luduvo-style #111111 Sidebar -->
<aside
	data-slot="nimeko-sidebar"
	data-open={open ? '' : undefined}
	class="sidebar"
	aria-label="Sidebar navigation"
>
	<div class="sidebar-top">
		<div class="sidebar-header">
			<a href="/" class="brand-link" onclick={() => (open = false)} aria-label="Nimeko home">
				<img src="/nimeko-full.png" alt="Nimeko" class="brand-logo-sidebar" />
			</a>

			<button
				type="button"
				class="collapse-btn"
				aria-label="Close sidebar"
				onclick={() => (open = false)}
			>
				<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<rect width="18" height="18" x="3" y="3" rx="2" />
					<path d="M9 3v18" />
				</svg>
			</button>
		</div>

		<nav class="nav-list">
			{#each items as item (item.id)}
				{@const active = activeId === item.id}
				{@const badgeCount = item.id === 'mylist' ? watchlistCount : (item.badge ?? 0)}
				{#if item.href}
					<a
						href={item.href}
						class="nav-item"
						data-active={active ? '' : undefined}
						onclick={() => (open = false)}
					>
						<span class="nav-icon" aria-hidden="true">
							{#if item.icon === 'lab'}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<polyline points="16 18 22 12 16 6" />
									<polyline points="8 6 2 12 8 18" />
								</svg>
							{:else}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
									<polyline points="15 3 21 3 21 9" />
									<line x1="10" y1="14" x2="21" y2="3" />
								</svg>
							{/if}
						</span>
						<span class="nav-label">{item.label}</span>
						{#if item.external}
							<svg class="ext-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M15 3h6v6" />
								<path d="M10 14 21 3" />
								<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
							</svg>
						{/if}
					</a>
				{:else}
					<button
						type="button"
						class="nav-item"
						data-active={active ? '' : undefined}
						onclick={() => handleSelect(item.id)}
					>
						<span class="nav-icon" aria-hidden="true">
							{#if item.icon === 'home'}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
									<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
									<path d="M9 22V12h6v10" />
								</svg>
							{:else if item.icon === 'browse'}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<circle cx="12" cy="12" r="10" />
									<polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
								</svg>
							{:else if item.icon === 'trending'}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
									<polyline points="16 7 22 7 22 13" />
								</svg>
							{:else if item.icon === 'mylist'}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
								</svg>
							{:else if item.icon === 'schedule'}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<rect width="18" height="18" x="3" y="4" rx="2" />
									<path d="M16 2v4M8 2v4M3 10h18" />
								</svg>
							{:else}
								<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
									<circle cx="12" cy="12" r="3" />
									<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
								</svg>
							{/if}
						</span>
						<span class="nav-label">{item.label}</span>
						{#if badgeCount > 0}
							<span class="red-badge">{badgeCount}</span>
						{/if}
					</button>
				{/if}
			{/each}
		</nav>
	</div>

	<div class="sidebar-footer">
		<div class="footer-pills">
			<span class="pill-chip">
				<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
					<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
				</svg>
				<span>{watchlistCount}</span>
			</span>
			<button
				type="button"
				class="pill-chip pill-btn"
				onclick={() => {
					open = false;
					onOpenCommand?.();
				}}
			>
				Command
			</button>
		</div>

		<div class="profile-row">
			<img src="/nimeko.png" alt="Nimeko" class="profile-avatar" />
			<div class="profile-meta">
				<span class="profile-name">Nimeko</span>
				<span class="profile-handle">@iridcury</span>
			</div>
		</div>
	</div>
</aside>

<style>
	/* Collapsed Top Header — Flush Left Hamburger + Logo */
	.topbar {
		position: sticky;
		top: 0;
		z-index: 30;
		width: 100%;
		height: 3.6rem;
		padding-inline: 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		background: #0a0a0a;
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
	}

	.topbar-left {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		flex-shrink: 0;
	}

	.hamburger-btn,
	.right-btn {
		width: 2.35rem;
		height: 2.35rem;
		border-radius: 0.5rem;
		border: 0;
		outline: none;
		background: #141414;
		color: #ebebeb;
		display: grid;
		place-items: center;
		cursor: pointer;
		transition: background 140ms ease;
	}

	.hamburger-btn:hover,
	.right-btn:hover {
		background: #181818;
	}

	.nav-search {
		flex: 1;
		max-width: 26rem;
		height: 2.3rem;
		padding-inline: 0.75rem;
		display: flex;
		align-items: center;
		gap: 0.55rem;
		border-radius: 0.5rem;
		background: #141414;
		box-shadow:
			0 12px 26px -14px rgba(0, 0, 0, 0.82),
			0 2px 6px -2px rgba(0, 0, 0, 0.6);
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
		font-size: 0.85rem;
		outline: none;
	}

	.nav-search-input::placeholder {
		color: #8c8c8c;
	}

	.nav-search-kbd {
		border: 0;
		background: transparent;
		color: #8c8c8c;
		font-size: 0.7rem;
		cursor: pointer;
	}

	.topbar-right {
		display: flex;
		align-items: center;
		flex-shrink: 0;
	}

	@media (max-width: 44rem) {
		.nav-search {
			display: none;
		}
	}

	/* Backdrop */
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 45;
		background: rgba(0, 0, 0, 0.58);
		backdrop-filter: blur(4px);
		-webkit-backdrop-filter: blur(4px);
		opacity: 0;
		pointer-events: none;
		transition: opacity 240ms cubic-bezier(0.22, 1, 0.36, 1) !important;
	}

	.backdrop[data-open] {
		opacity: 1;
		pointer-events: auto;
	}

	/* 1:1 Luduvo-style Expanded Sidebar */
	.sidebar {
		position: fixed;
		top: 0;
		left: 0;
		bottom: 0;
		z-index: 50;
		width: min(88vw, 15.75rem);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 0.95rem 0.55rem 0.9rem;
		background: #111111;
		border-right: 1px solid rgba(255, 255, 255, 0.03);
		color: #ebebeb;
		overflow-y: auto;
		scrollbar-width: none;
		transform: translateX(-100%);
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1) !important;
	}

	.sidebar::-webkit-scrollbar {
		display: none;
	}

	.sidebar[data-open] {
		transform: translateX(0);
	}

	.sidebar-top {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		width: 100%;
	}

	.sidebar-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-inline: 0.55rem 0.25rem;
		height: 2.25rem;
	}

	.brand-link {
		display: inline-flex;
		align-items: center;
		text-decoration: none;
		color: #f0f0f0;
	}

	.brand-logo {
		height: 2.35rem;
		width: auto;
		display: block;
		object-fit: contain;
	}

	.brand-logo-sidebar {
		height: 2.55rem;
		width: auto;
		display: block;
		object-fit: contain;
	}

	.collapse-btn {
		width: 2rem;
		height: 2rem;
		border-radius: 0.45rem;
		border: 0;
		background: transparent;
		color: #8c8c8c;
		display: grid;
		place-items: center;
		cursor: pointer;
		transition:
			background 140ms ease,
			color 140ms ease;
	}

	.collapse-btn:hover {
		background: rgba(24, 24, 24, 0.6);
		color: #f0f0f0;
	}

	.nav-list {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		width: 100%;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		width: 100%;
		height: 2.5rem;
		padding-inline: 0.72rem;
		border-radius: 0.25rem;
		border: 0;
		outline: none;
		background: transparent;
		text-decoration: none;
		text-align: left;
		font-size: 0.92rem;
		font-weight: 500;
		color: #8c8c8c;
		cursor: pointer;
		transition:
			background 140ms ease,
			color 140ms ease;
	}

	.nav-item:hover {
		background: rgba(24, 24, 24, 0.6);
		color: #ebebeb;
	}

	.nav-item[data-active] {
		background: #181818;
		border: 0;
		outline: none;
		box-shadow: none;
		color: #f0f0f0;
		font-weight: 600;
	}

	.nav-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.nav-label {
		flex: 1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.ext-icon {
		color: #8c8c8c;
		flex-shrink: 0;
	}

	.red-badge {
		min-width: 1.25rem;
		height: 1.15rem;
		padding-inline: 0.35rem;
		border-radius: 0.3rem;
		background: #e11d48;
		color: #ffffff;
		font-size: 0.7rem;
		font-weight: 700;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		line-height: 1;
	}

	.sidebar-footer {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		padding-top: 1rem;
		width: 100%;
	}

	.footer-pills {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding-inline: 0.15rem;
	}

	.pill-chip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		height: 2.55rem;
		padding-inline: 1rem;
		border-radius: 0.375rem;
		border: 0;
		background: #181818;
		color: #f0f0f0;
		font-size: 0.88rem;
		font-weight: 600;
		white-space: nowrap;
	}

	.pill-btn {
		cursor: pointer;
		transition: background 140ms ease;
	}

	.pill-btn:hover {
		background: #222222;
	}

	.profile-row {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.25rem 0.35rem;
	}

	.profile-avatar {
		width: 2rem;
		height: 2rem;
		border-radius: 9999px;
		object-fit: contain;
		background: #181818;
		flex-shrink: 0;
	}

	.profile-meta {
		display: flex;
		flex-direction: column;
		line-height: 1.25;
	}

	.profile-name {
		font-size: 0.84rem;
		font-weight: 650;
		color: #f0f0f0;
	}

	.profile-handle {
		font-size: 0.72rem;
		color: #8c8c8c;
	}
</style>
