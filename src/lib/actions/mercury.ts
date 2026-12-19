export interface MercuryTelemetry {
	x: number;
	y: number;
	angle: number;
	tiltX: number;
	tiltY: number;
}

export interface MercuryActionOptions {
	/** Enable subtle 3D perspective tilt on pointer move */
	tilt?: boolean;
	/** Maximum tilt angle in degrees */
	maxTilt?: number;
	/** Enable subtle magnetic pull toward the pointer */
	magnetic?: boolean;
	/** Maximum magnetic pull in pixels */
	magneticStrength?: number;
	/** Optional live optical telemetry callback */
	onTelemetry?: (data: MercuryTelemetry) => void;
}

/**
 * Svelte action that drives pointer-reactive Iridcury specular reflections,
 * thin-film holographic angle shifts, optional 3D tilt, and magnetic pull.
 */
export function mercury(node: HTMLElement, options: MercuryActionOptions = {}) {
	let opts = { tilt: false, maxTilt: 6, magnetic: false, magneticStrength: 4, ...options };
	let rafId = 0;

	function updateFromPointer(event: PointerEvent) {
		const rect = node.getBoundingClientRect();
		if (!rect.width || !rect.height) return;

		const rx = (event.clientX - rect.left) / rect.width;
		const ry = (event.clientY - rect.top) / rect.height;
		const cx = Math.max(0, Math.min(1, rx));
		const cy = Math.max(0, Math.min(1, ry));

		if (rafId) cancelAnimationFrame(rafId);
		rafId = requestAnimationFrame(() => {
			node.style.setProperty('--mx', `${(cx * 100).toFixed(2)}%`);
			node.style.setProperty('--my', `${(cy * 100).toFixed(2)}%`);

			const angle = Math.atan2(cy - 0.5, cx - 0.5) * (180 / Math.PI) + 180;
			node.style.setProperty('--holo-angle', `${angle.toFixed(1)}deg`);

			let tiltX = 0;
			let tiltY = 0;
			if (opts.tilt) {
				tiltY = (cx - 0.5) * 2 * opts.maxTilt;
				tiltX = (0.5 - cy) * 2 * opts.maxTilt;
				node.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
				node.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
			}

			if (opts.magnetic) {
				const magX = (cx - 0.5) * 2 * opts.magneticStrength;
				const magY = (cy - 0.5) * 2 * opts.magneticStrength;
				node.style.setProperty('--mag-x', `${magX.toFixed(2)}px`);
				node.style.setProperty('--mag-y', `${magY.toFixed(2)}px`);
			}

			opts.onTelemetry?.({
				x: Math.round(cx * 100),
				y: Math.round(cy * 100),
				angle: Number(angle.toFixed(1)),
				tiltX: Number(tiltX.toFixed(1)),
				tiltY: Number(tiltY.toFixed(1))
			});
		});
	}

	function reset() {
		if (rafId) cancelAnimationFrame(rafId);
		node.style.setProperty('--tilt-x', '0deg');
		node.style.setProperty('--tilt-y', '0deg');
		node.style.setProperty('--mag-x', '0px');
		node.style.setProperty('--mag-y', '0px');
	}

	node.addEventListener('pointermove', updateFromPointer);
	node.addEventListener('pointerleave', reset);

	return {
		update(next: MercuryActionOptions = {}) {
			opts = { tilt: false, maxTilt: 6, magnetic: false, magneticStrength: 4, ...next };
			if (!opts.tilt) {
				node.style.setProperty('--tilt-x', '0deg');
				node.style.setProperty('--tilt-y', '0deg');
			}
			if (!opts.magnetic) {
				node.style.setProperty('--mag-x', '0px');
				node.style.setProperty('--mag-y', '0px');
			}
		},
		destroy() {
			if (rafId) cancelAnimationFrame(rafId);
			node.removeEventListener('pointermove', updateFromPointer);
			node.removeEventListener('pointerleave', reset);
		}
	};
}
