<script lang="ts">
	export interface DockAction {
		id: string;
		label: string;
		badge?: string;
		onclick: () => void;
	}

	interface Props {
		actions: DockAction[];
	}

	let { actions }: Props = $props();
</script>

<nav data-slot="holo-dock" class="ui-dock" aria-label="Quick actions dock">
	{#each actions as action (action.id)}
		<button type="button" class="ui-dock-item" onclick={action.onclick}>
			<span>{action.label}</span>
			{#if action.badge}
				<kbd class="ui-dock-kbd mono">{action.badge}</kbd>
			{/if}
		</button>
	{/each}
</nav>

<style>
	.ui-dock {
		position: fixed;
		left: 50%;
		bottom: var(--space-4);
		transform: translateX(-50%);
		z-index: 40;
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.35rem;
		border-radius: var(--radius-md);
		background: color-mix(in oklab, var(--bg-mercury-2) 82%, transparent);
		backdrop-filter: blur(24px) saturate(165%);
		-webkit-backdrop-filter: blur(24px) saturate(165%);
		box-shadow: var(--shadow-floating);
	}

	.ui-dock-item {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		height: 2.15rem;
		padding-inline: 0.85rem;
		border-radius: var(--radius-control);
		border: 0;
		font-size: 0.8rem;
		font-weight: 550;
		color: var(--fg-secondary);
		white-space: nowrap;
		transition:
			transform 220ms var(--ease-spring),
			color var(--duration-fast) var(--ease-mercury),
			background var(--duration-fast) var(--ease-mercury);
	}

	.ui-dock-item:hover {
		color: var(--fg-primary);
		background: color-mix(in oklab, var(--accent) 16%, var(--bg-obsidian));
		transform: translateY(-3px) scale(1.03);
	}

	.ui-dock-item:active {
		transform: translateY(0) scale(0.98);
	}

	.ui-dock-kbd {
		font-size: 0.68rem;
		padding: 0.12rem 0.36rem;
		border-radius: var(--radius-xs);
		background: var(--bg-obsidian);
		color: var(--fg-muted);
	}
</style>
