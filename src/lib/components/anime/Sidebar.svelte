<script lang="ts">
	import { onMount } from 'svelte';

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

	let navEl = $state<HTMLElement | undefined>(undefined);
	let itemEls: Record<string, HTMLElement | null> = {};
	let underlineLeft = $state(0);
	let underlineWidth = $state(0);
	let ready = $state(false);
	let hovered = $state(false);

	function measure() {
		const el = itemEls[activeId];
		if (!el || !navEl) return;
		const navRect = navEl.getBoundingClientRect();
		const elRect = el.getBoundingClientRect();
		underlineLeft = elRect.left - navRect.left + 6;
		underlineWidth = Math.max(18, elRect.width - 12);
		ready = true;
	}

	$effect(() => {
		void activeId;
		void items;
		measure();
	});

	onMount(() => {
		measure();
		if (!navEl) return;

		let rafId = 0;
		const syncLoop = () => {
			measure();
			if (hovered) {
				rafId = requestAnimationFrame(syncLoop);
			}
		};

		const ro = new ResizeObserver(measure);
		ro.observe(navEl);

		const onEnter = () => {
			hovered = true;
			cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(syncLoop);
		};
		const onLeave = () => {
			setTimeout(() => {
				hovered = false;
				cancelAnimationFrame(rafId);
				measure();
			}, 360);
		};

		navEl.addEventListener('pointerenter', onEnter);
		navEl.addEventListener('pointerleave', onLeave);

		return () => {
			ro.disconnect();
			cancelAnimationFrame(rafId);
			navEl?.removeEventListener('pointerenter', onEnter);
			navEl?.removeEventListener('pointerleave', onLeave);
		};
	});
</script>

<svelte:window onresize={measure} />

<header data-slot="nimeko-topbar" class="topbar-nav">
	<div class="topbar-inner">
		<div class="topbar-left">
			<a href="/" class="brand" aria-label="Nimeko home">
				<img src="/nimeko.png" alt="Nimeko" class="brand-icon" />
			</a>

			<nav bind:this={navEl} class="icon-nav" aria-label="Primary navigation">
				<span
					class="nav-underline"
					data-ready={ready ? '' : undefined}
					style:transform={`translateX(${underlineLeft}px)`}
					style:width={`${underlineWidth}px`}
					aria-hidden="true"
				></span>

				{#each items as item (item.id)}
					{@const active = activeId === item.id}
					{#if item.href}
						<a
							bind:this={itemEls[item.id]}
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
							<span class="nav-label"><span>{item.label}</span></span>
						</a>
					{:else}
						<button
							bind:this={itemEls[item.id]}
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
							<span class="nav-label"><span>{item.label}</span></span>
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
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}

	/* Single shared gliding white underline */
	.nav-underline {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 2px;
		border-radius: 1px;
		background: #f0f0f0;
		opacity: 0;
		pointer-events: none;
		transition:
			transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
			width 320ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 180ms ease;
	}

	.nav-underline[data-ready] {
		opacity: 1;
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
		font-size: 0.85rem;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		transition: color 200ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.nav-svg {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	/* Silky grid-track label reveal (zero scaling, zero jitter) */
	.nav-label {
		display: inline-grid;
		grid-template-columns: 0fr;
		overflow: hidden;
		margin-left: 0;
		opacity: 0;
		transform: translateX(-5px);
		filter: blur(2px);
		color: #ebebeb;
		transition:
			grid-template-columns 300ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
			filter 240ms cubic-bezier(0.22, 1, 0.36, 1),
			margin-left 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.nav-label > span {
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
	}

	.icon-nav-item:hover {
		color: #ebebeb;
	}

	.icon-nav-item:hover .nav-label,
	.icon-nav-item:focus-visible .nav-label {
		grid-template-columns: 1fr;
		opacity: 1;
		transform: translateX(0);
		filter: blur(0);
		margin-left: 0.48rem;
	}

	.icon-nav-item[data-active] {
		color: #f0f0f0;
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
