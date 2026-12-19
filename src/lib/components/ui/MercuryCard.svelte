<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mercury, type MercuryTelemetry } from '#lib/actions/mercury.js';

	export type MercuryMaterial = 'mercury' | 'prism' | 'glass';
	export type MercuryElevation = 'recessed' | 'surface' | 'floating';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		material?: MercuryMaterial;
		elevation?: MercuryElevation;
		tilt?: boolean;
		maxTilt?: number;
		padding?: 'none' | 'sm' | 'md' | 'lg';
		onTelemetry?: (data: MercuryTelemetry) => void;
		children?: Snippet;
	}

	let {
		material = 'mercury',
		elevation = 'surface',
		tilt = false,
		maxTilt = 5,
		padding = 'md',
		onTelemetry,
		class: className = '',
		children,
		...rest
	}: Props = $props();
</script>

<div
	data-slot="mercury-card"
	data-material={material}
	data-elevation={elevation}
	data-padding={padding}
	use:mercury={{ tilt, maxTilt, onTelemetry }}
	class="mercury-surface ui-mercury-card {className}"
	{...rest}
>
	<div class="ui-mercury-card-content">
		{@render children?.()}
	</div>
</div>

<style>
	.ui-mercury-card {
		overflow: hidden;
	}

	.ui-mercury-card-content {
		position: relative;
		z-index: 3;
	}

	.ui-mercury-card[data-padding='sm'] .ui-mercury-card-content {
		padding: var(--space-4);
	}

	.ui-mercury-card[data-padding='md'] .ui-mercury-card-content {
		padding: var(--space-6);
	}

	.ui-mercury-card[data-padding='lg'] .ui-mercury-card-content {
		padding: var(--space-8);
	}
</style>
