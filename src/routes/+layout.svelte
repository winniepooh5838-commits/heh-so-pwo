<script lang="ts">
	import '#lib/styles/index.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Nimeko — Iridcury UI</title>
	<meta
		name="description"
		content="Nimeko, powered by the Iridcury borderless white-first holographic mercury UI system built with SvelteKit, Vite, and CUBE CSS @layer."
	/>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
