<script lang="ts">
	export interface ToastItem {
		id: number;
		title: string;
		detail?: string;
	}

	interface Props {
		toasts: ToastItem[];
		ondismiss: (id: number) => void;
	}

	let { toasts, ondismiss }: Props = $props();
</script>

<div data-slot="holo-toast-region" class="ui-toast-region" aria-live="polite">
	{#each toasts as toast (toast.id)}
		<div data-slot="holo-toast" class="ui-toast">
			<div class="ui-toast-body">
				<span class="ui-toast-dot" aria-hidden="true"></span>
				<div class="stack" style:--stack-gap="0.1rem">
					<span class="type-sm fw-semibold">{toast.title}</span>
					{#if toast.detail}
						<span class="type-xs muted">{toast.detail}</span>
					{/if}
				</div>
			</div>

			<button
				type="button"
				class="ui-toast-close type-xs subtle"
				aria-label="Dismiss notification"
				onclick={() => ondismiss(toast.id)}
			>
				✕
			</button>

			<span class="ui-toast-progress" aria-hidden="true"></span>
		</div>
	{/each}
</div>

<style>
	@keyframes toast-in {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.96);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes toast-sweep {
		from {
			transform: scaleX(1);
		}
		to {
			transform: scaleX(0);
		}
	}

	.ui-toast-region {
		position: fixed;
		right: var(--space-5);
		bottom: 5.25rem;
		z-index: 50;
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		width: min(calc(100vw - 2 * var(--space-5)), 22rem);
		pointer-events: none;
	}

	.ui-toast {
		position: relative;
		overflow: hidden;
		pointer-events: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		padding: 0.78rem 0.95rem;
		border-radius: var(--radius-md);
		background: color-mix(in oklab, var(--bg-mercury-2) 86%, transparent);
		backdrop-filter: blur(22px) saturate(160%);
		-webkit-backdrop-filter: blur(22px) saturate(160%);
		box-shadow: var(--shadow-floating);
		animation: toast-in 260ms var(--ease-spring);
	}

	.ui-toast-body {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.ui-toast-dot {
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		flex-shrink: 0;
		background: var(--accent);
		box-shadow: 0 0 12px var(--accent);
	}

	.ui-toast-close {
		width: 1.5rem;
		height: 1.5rem;
		border-radius: var(--radius-xs);
		display: grid;
		place-items: center;
		transition: background var(--duration-fast) ease;
	}

	.ui-toast-close:hover {
		background: var(--bg-obsidian);
		color: var(--fg-primary);
	}

	.ui-toast-progress {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 2px;
		transform-origin: left;
		background: linear-gradient(90deg, var(--accent-bright), var(--accent));
		animation: toast-sweep 3.4s linear forwards;
	}
</style>
