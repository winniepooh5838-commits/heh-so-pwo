<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { mercury } from '#lib/actions/mercury.js';

	export type HoloButtonVariant = 'mercury' | 'prism' | 'chrome' | 'ghost';
	export type HoloButtonSize = 'sm' | 'md' | 'lg';

	interface Ripple {
		id: number;
		x: number;
		y: number;
	}

	interface Props extends HTMLButtonAttributes {
		variant?: HoloButtonVariant;
		size?: HoloButtonSize;
		magnetic?: boolean;
		children?: Snippet;
	}

	let {
		variant = 'mercury',
		size = 'md',
		magnetic = true,
		class: className = '',
		type = 'button',
		onclick,
		children,
		...rest
	}: Props = $props();

	let ripples = $state<Ripple[]>([]);
	let nextId = 0;

	function handleClick(e: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
		const rect = e.currentTarget.getBoundingClientRect();
		const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
		const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
		const id = ++nextId;
		ripples = [...ripples, { id, x, y }];
		setTimeout(() => {
			ripples = ripples.filter((r) => r.id !== id);
		}, 560);
		onclick?.(e);
	}
</script>

<button
	data-slot="holo-button"
	data-variant={variant}
	data-size={size}
	{type}
	use:mercury={{ magnetic: magnetic && variant !== 'ghost', magneticStrength: 3 }}
	class="ui-holo-button {className}"
	onclick={handleClick}
	{...rest}
>
	<span class="ui-holo-button-sheen" aria-hidden="true"></span>
	<span class="ui-holo-button-glint" aria-hidden="true"></span>
	{#each ripples as r (r.id)}
		<span
			class="ui-holo-ripple"
			style:left={`${r.x}px`}
			style:top={`${r.y}px`}
			aria-hidden="true"
		></span>
	{/each}
	<span class="ui-holo-button-label">
		{@render children?.()}
	</span>
</button>

<style>
	@keyframes caustic-ripple {
		0% {
			transform: translate(-50%, -50%) scale(0);
			opacity: 0.55;
		}
		100% {
			transform: translate(-50%, -50%) scale(2.8);
			opacity: 0;
		}
	}

	.ui-holo-button {
		--mx: 50%;
		--my: 50%;
		--mag-x: 0px;
		--mag-y: 0px;
		position: relative;
		isolation: isolate;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		border-radius: var(--radius-control);
		font-weight: 550;
		letter-spacing: -0.01em;
		white-space: nowrap;
		overflow: hidden;
		user-select: none;
		transform: translate3d(var(--mag-x), var(--mag-y), 0);
		transition:
			transform 200ms var(--ease-mercury),
			box-shadow var(--duration-med) var(--ease-mercury),
			background var(--duration-med) var(--ease-mercury);
	}

	.ui-holo-button:active:not(:disabled) {
		transform: translate3d(var(--mag-x), var(--mag-y), 0) scale(0.97);
	}

	.ui-holo-button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	/* Sizes */
	.ui-holo-button[data-size='sm'] {
		height: 2.05rem;
		padding-inline: 0.85rem;
		font-size: 0.8125rem;
	}

	.ui-holo-button[data-size='md'] {
		height: 2.45rem;
		padding-inline: 1.05rem;
		font-size: 0.875rem;
	}

	.ui-holo-button[data-size='lg'] {
		height: 2.85rem;
		padding-inline: 1.35rem;
		font-size: 0.925rem;
	}

	.ui-holo-button-label {
		position: relative;
		z-index: 3;
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}

	.ui-holo-button-sheen {
		position: absolute;
		inset: 0;
		z-index: 1;
		background: radial-gradient(
			140px circle at var(--mx) var(--my),
			oklch(1 0 0 / 0.28) 0%,
			color-mix(in oklab, var(--accent-bright) 18%, transparent) 36%,
			transparent 74%
		);
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--duration-fast) var(--ease-mercury);
	}

	.ui-holo-button:hover:not(:disabled) .ui-holo-button-sheen {
		opacity: 1;
	}

	/* Diagonal anisotropic glint sweep on hover */
	.ui-holo-button-glint {
		position: absolute;
		inset: 0;
		z-index: 2;
		background: linear-gradient(
			112deg,
			transparent 30%,
			oklch(1 0 0 / 0.32) 48%,
			color-mix(in oklab, var(--accent-bright) 22%, transparent) 54%,
			transparent 70%
		);
		transform: translateX(-120%);
		pointer-events: none;
		transition: transform 520ms var(--ease-mercury);
	}

	.ui-holo-button:hover:not(:disabled) .ui-holo-button-glint {
		transform: translateX(120%);
	}

	.ui-holo-ripple {
		position: absolute;
		z-index: 2;
		width: 6.5rem;
		height: 6.5rem;
		border-radius: 50%;
		pointer-events: none;
		background: radial-gradient(
			circle,
			color-mix(in oklab, var(--accent-bright) 55%, white) 0%,
			transparent 70%
		);
		animation: caustic-ripple 540ms var(--ease-mercury) forwards;
	}

	/* Variant: Mercury (dark #181818 surface) */
	.ui-holo-button[data-variant='mercury'] {
		color: #ebebeb;
		background: #181818;
		border: 0;
		box-shadow: none;
	}

	.ui-holo-button[data-variant='mercury']:hover:not(:disabled) {
		color: #f0f0f0;
		background: #222222;
		box-shadow: var(--shadow-glow-holo);
	}

	/* Variant: Prism (single-accent CTA) */
	.ui-holo-button[data-variant='prism'] {
		color: #f0f0f0;
		font-weight: 600;
		background: linear-gradient(
			135deg,
			var(--accent-bright) 0%,
			var(--accent) 48%,
			var(--accent-deep) 100%
		);
		border: 0;
		box-shadow: 0 12px 28px -12px color-mix(in oklab, var(--accent) 55%, transparent);
	}

	.ui-holo-button[data-variant='prism']:hover:not(:disabled) {
		filter: brightness(1.08);
		box-shadow: 0 16px 34px -10px color-mix(in oklab, var(--accent) 68%, transparent);
	}

	/* Variant: Chrome (crisp high-contrast light button on #0a0a0a) */
	.ui-holo-button[data-variant='chrome'] {
		color: #0a0a0a;
		font-weight: 600;
		background: #f0f0f0;
		border: 0;
		box-shadow: none;
	}

	.ui-holo-button[data-variant='chrome']:hover:not(:disabled) {
		background: #ffffff;
	}

	/* Variant: Ghost */
	.ui-holo-button[data-variant='ghost'] {
		color: #8c8c8c;
		background: transparent;
		border: 0;
	}

	.ui-holo-button[data-variant='ghost']:hover:not(:disabled) {
		color: #f0f0f0;
		background: rgba(24, 24, 24, 0.6);
	}
</style>
