<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		enabled?: boolean;
	}

	let { enabled = true }: Props = $props();

	let auraEl = $state<HTMLDivElement | undefined>(undefined);

	onMount(() => {
		const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (prefersReduced) return;

		let targetX = window.innerWidth * 0.5;
		let targetY = window.innerHeight * 0.35;
		let currentX = targetX;
		let currentY = targetY;
		let rafId = 0;

		function onPointerMove(e: PointerEvent) {
			targetX = e.clientX;
			targetY = e.clientY;
		}

		function tick() {
			currentX += (targetX - currentX) * 0.1;
			currentY += (targetY - currentY) * 0.1;
			if (auraEl) {
				auraEl.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) translate(-50%, -50%)`;
			}
			rafId = requestAnimationFrame(tick);
		}

		window.addEventListener('pointermove', onPointerMove, { passive: true });
		rafId = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(rafId);
			window.removeEventListener('pointermove', onPointerMove);
		};
	});
</script>

{#if enabled}
	<div bind:this={auraEl} data-slot="cursor-aura" class="ui-cursor-aura" aria-hidden="true"></div>
{/if}

<style>
	.ui-cursor-aura {
		position: fixed;
		top: 0;
		left: 0;
		width: 34rem;
		height: 34rem;
		border-radius: 50%;
		pointer-events: none;
		z-index: 0;
		background: radial-gradient(
			circle,
			color-mix(in oklab, var(--accent) 11%, transparent) 0%,
			color-mix(in oklab, var(--accent-bright) 5%, transparent) 38%,
			transparent 70%
		);
		will-change: transform;
		opacity: calc(0.75 * var(--holo-intensity));
	}
</style>
