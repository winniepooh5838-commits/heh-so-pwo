<script lang="ts">
	import { onMount } from 'svelte';

	export type OpticalStyle =
		| 'iridcury'
		| 'etched'
		| 'ferrofluid'
		| 'titanium'
		| 'dichroic'
		| 'obsidian';

	interface Props {
		class?: string;
		intensity?: number;
		accentRgb?: [number, number, number];
		styleMode?: OpticalStyle;
	}

	let {
		class: className = '',
		intensity = 0.85,
		accentRgb = [168, 108, 255],
		styleMode = 'iridcury'
	}: Props = $props();

	let canvas: HTMLCanvasElement | undefined;

	onMount(() => {
		const el = canvas;
		if (!el) return;
		const ctx = el.getContext('2d');
		if (!ctx) return;

		const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let rafId = 0;
		let pointerX = 0.5;
		let pointerY = 0.45;
		let width = 0;
		let height = 0;

		function resize() {
			if (!el || !ctx) return;
			const rect = el.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			width = rect.width;
			height = rect.height;
			el.width = Math.max(1, Math.floor(width * dpr));
			el.height = Math.max(1, Math.floor(height * dpr));
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		}

		function onPointerMove(e: PointerEvent) {
			if (!el) return;
			const rect = el.getBoundingClientRect();
			pointerX = (e.clientX - rect.left) / Math.max(1, rect.width);
			pointerY = (e.clientY - rect.top) / Math.max(1, rect.height);
		}

		function draw(time: number) {
			if (!ctx) return;
			const t = time * 0.00042;
			ctx.clearRect(0, 0, width, height);

			const alpha = Math.max(0.15, Math.min(1, intensity));
			const [ar, ag, ab] = accentRgb;
			const isDark = styleMode === 'obsidian';
			const isFerro = styleMode === 'ferrofluid';
			const isTitanium = styleMode === 'titanium';
			const isDichroic = styleMode === 'dichroic';
			const isEtched = styleMode === 'etched';

			// Ambient optical light lobes
			ctx.globalCompositeOperation = isDark ? 'lighter' : 'multiply';

			const lobes = [
				{
					x: width * (0.26 + Math.sin(t * 1.05) * 0.12 + (pointerX - 0.5) * 0.1),
					y: height * (0.4 + Math.cos(t * 0.9) * 0.14 + (pointerY - 0.5) * 0.08),
					r: Math.max(width, height) * (isFerro ? 0.32 : 0.36),
					rgb: isDark ? '240, 240, 245' : '210, 210, 220',
					a: (isDark ? 0.12 : isFerro ? 0.14 : 0.08) * alpha
				},
				{
					x:
						width *
						((isDichroic ? 1 - pointerX : pointerX) * 0.22 +
							0.56 +
							Math.cos(t * 0.85) * 0.14),
					y: height * (0.38 + Math.sin(t * 1.15) * 0.15 + (pointerY - 0.5) * 0.1),
					r: Math.max(width, height) * (isDichroic ? 0.46 : 0.42),
					rgb: `${ar}, ${ag}, ${ab}`,
					a: (isDark ? 0.22 : isEtched ? 0.09 : 0.16) * alpha
				},
				{
					x: width * (0.48 + Math.sin(t * 0.75 + 2) * 0.14 - (pointerX - 0.5) * 0.08),
					y: height * (0.62 + Math.cos(t * 1.05 + 1) * 0.12),
					r: Math.max(width, height) * 0.28,
					rgb: isDark ? '255, 255, 255' : `${ar}, ${ag}, ${ab}`,
					a: (isDark ? 0.09 : isFerro ? 0.12 : 0.07) * alpha
				}
			];

			for (const lobe of lobes) {
				const grad = ctx.createRadialGradient(lobe.x, lobe.y, 0, lobe.x, lobe.y, lobe.r);
				grad.addColorStop(0, `rgba(${lobe.rgb}, ${lobe.a.toFixed(3)})`);
				grad.addColorStop(0.55, `rgba(${lobe.rgb}, ${(lobe.a * 0.2).toFixed(3)})`);
				grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
				ctx.fillStyle = grad;
				ctx.beginPath();
				ctx.arc(lobe.x, lobe.y, lobe.r, 0, Math.PI * 2);
				ctx.fill();
			}

			// Brushed Titanium anisotropic light streak
			if (isTitanium) {
				ctx.globalCompositeOperation = isDark ? 'lighter' : 'multiply';
				const cx = width * (0.2 + pointerX * 0.6);
				const streak = ctx.createLinearGradient(cx - 180, 0, cx + 180, height);
				streak.addColorStop(0, 'rgba(0,0,0,0)');
				streak.addColorStop(0.45, `rgba(180,180,190,${(0.08 * alpha).toFixed(3)})`);
				streak.addColorStop(0.55, `rgba(${ar},${ag},${ab},${(0.11 * alpha).toFixed(3)})`);
				streak.addColorStop(1, 'rgba(0,0,0,0)');
				ctx.fillStyle = streak;
				ctx.fillRect(0, 0, width, height);
			}

			// Precision monochrome halftone / etched dot field
			ctx.globalCompositeOperation = 'source-over';
			const step = isEtched ? 16 : 22;
			for (let y = step / 2; y < height; y += step) {
				for (let x = step / 2; x < width; x += step) {
					const wave =
						Math.sin(x * 0.015 + t * 2.2) * Math.cos(y * 0.018 - t * 1.8);
					const radius = isEtched ? 0.72 : 0.65 + (wave + 1) * 0.4;
					const baseDot = isEtched ? 0.03 : 0.04;
					const dotAlpha = (baseDot + (wave + 1) * 0.036) * alpha;
					ctx.fillStyle = isDark
						? `rgba(245, 245, 250, ${dotAlpha.toFixed(3)})`
						: `rgba(20, 20, 26, ${(dotAlpha * 0.85).toFixed(3)})`;
					ctx.beginPath();
					ctx.arc(x, y, radius, 0, Math.PI * 2);
					ctx.fill();
				}
			}

			if (!prefersReduced) {
				rafId = requestAnimationFrame(draw);
			}
		}

		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(el);
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		rafId = requestAnimationFrame(draw);

		return () => {
			cancelAnimationFrame(rafId);
			observer.disconnect();
			window.removeEventListener('pointermove', onPointerMove);
		};
	});
</script>

<canvas
	bind:this={canvas}
	data-slot="mercury-canvas"
	aria-hidden="true"
	class="ui-mercury-canvas {className}"
></canvas>

<style>
	.ui-mercury-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
