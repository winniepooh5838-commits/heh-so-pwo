<script lang="ts">
	import '#lib/styles/index.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Nimeko — Iridcury UI</title>
	<meta
		name="description"
		content="Nimeko, powered by the Iridcury borderless white-first holographic mercury UI system built with SvelteKit, Vite, and CUBE CSS @layer."
	/>
	<link rel="icon" type="image/png" href="/nimeko.png" />
	<link rel="apple-touch-icon" href="/nimeko.png" />
</svelte:head>

{@render children()}
