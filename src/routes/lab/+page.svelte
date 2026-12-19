<script lang="ts">
	import {
		CursorAura,
		HoloBadge,
		HoloButton,
		HoloCommand,
		HoloDock,
		HoloInput,
		HoloPopover,
		HoloSwitch,
		HoloTabs,
		HoloToast,
		MercuryCanvas,
		MercuryCard
	} from '#lib';
	import type { MercuryTelemetry } from '#lib/actions/mercury.js';
	import type { MercuryMaterial } from '#lib/components/ui/MercuryCard.svelte';
	import type { OpticalStyle } from '#lib/components/ui/MercuryCanvas.svelte';
	import type { CommandItem } from '#lib/components/ui/HoloCommand.svelte';
	import type { ToastItem } from '#lib/components/ui/HoloToast.svelte';
	import type { DockAction } from '#lib/components/ui/HoloDock.svelte';

	interface StylePreset {
		id: OpticalStyle;
		label: string;
		tagline: string;
	}

	interface AccentPreset {
		id: string;
		label: string;
		hue: number;
		chroma: number;
		rgb: [number, number, number];
	}

	const stylePresets: StylePreset[] = [
		{
			id: 'iridcury',
			label: 'Iridcury',
			tagline: 'Sculpted white mercury slabs with pointer-reactive single-accent iridescence.'
		},
		{
			id: 'etched',
			label: 'Laser-Etched',
			tagline: 'Matte chalk-white surfaces with a hidden micro-grid revealed only by your cursor beam.'
		},
		{
			id: 'ferrofluid',
			label: 'Ferrofluid Silver',
			tagline: 'Molten silver chrome bands distorted in real time through an SVG ripple filter.'
		},
		{
			id: 'titanium',
			label: 'Brushed Silver',
			tagline: 'Fine directional metallic grain with a sliding specular light streak & caustic bloom.'
		},
		{
			id: 'dichroic',
			label: 'Dichroic Glass',
			tagline: 'Frosted borderless acrylic with opposing dual-layer silver and accent parallax.'
		},
		{
			id: 'obsidian',
			label: 'Obsidian Dark',
			tagline: 'Inverted dark-mode mercury counterpart for side-by-side comparison.'
		}
	];

	const accentPresets: AccentPreset[] = [
		{ id: 'purple', label: 'Purple', hue: 292, chroma: 0.21, rgb: [168, 108, 255] },
		{ id: 'cobalt', label: 'Cobalt', hue: 256, chroma: 0.21, rgb: [108, 146, 255] },
		{ id: 'crimson', label: 'Crimson', hue: 14, chroma: 0.21, rgb: [255, 96, 124] },
		{ id: 'emerald', label: 'Emerald', hue: 162, chroma: 0.17, rgb: [82, 235, 180] },
		{ id: 'mono', label: 'Pure Ink', hue: 260, chroma: 0.0, rgb: [160, 160, 170] }
	];

	let activeStyle = $state<OpticalStyle>('iridcury');
	let activeMaterial = $state<MercuryMaterial>('mercury');
	let activeAccentId = $state('purple');
	let enableTilt = $state(true);
	let enableAmbient = $state(true);
	let enableAura = $state(true);
	let iridescence = $state(0.85);
	let promptValue = $state('');
	let commandOpen = $state(false);
	let toasts = $state<ToastItem[]>([]);
	let toastCounter = 0;

	let telemetry = $state<MercuryTelemetry>({
		x: 50,
		y: 50,
		angle: 128.0,
		tiltX: 0.0,
		tiltY: 0.0
	});

	const activeStyleInfo = $derived(
		stylePresets.find((s) => s.id === activeStyle) ?? stylePresets[0]
	);

	const activeAccent = $derived(
		accentPresets.find((a) => a.id === activeAccentId) ?? accentPresets[0]
	);

	const materialTabs = [
		{ id: 'mercury', label: 'Iridcury Slab' },
		{ id: 'prism', label: 'Accent Foil' },
		{ id: 'glass', label: 'Frosted Glass' }
	];

	const swatches = [
		{ name: 'Canvas', token: '--bg-void' },
		{ name: 'Recessed', token: '--bg-obsidian' },
		{ name: 'Slab', token: '--bg-mercury-2' },
		{ name: 'Ink', token: '--fg-primary' },
		{ name: 'Accent Bright', token: '--accent-bright' },
		{ name: 'Accent Core', token: '--accent' }
	];

	function pushToast(title: string, detail?: string) {
		const id = ++toastCounter;
		toasts = [...toasts.slice(-2), { id, title, detail }];
		setTimeout(() => dismissToast(id), 3500);
	}

	function dismissToast(id: number) {
		toasts = toasts.filter((t) => t.id !== id);
	}

	function handleMaterialChange(id: string) {
		activeMaterial = id as MercuryMaterial;
	}

	function selectStyle(id: OpticalStyle) {
		activeStyle = id;
		const preset = stylePresets.find((s) => s.id === id);
		if (preset) pushToast(`Style: ${preset.label}`, preset.tagline);
	}

	function selectAccent(id: string) {
		activeAccentId = id;
		const preset = accentPresets.find((a) => a.id === id);
		if (preset) pushToast(`Accent: ${preset.label}`, `OKLCH hue ${preset.hue}°`);
	}

	function cycleStyle() {
		const idx = stylePresets.findIndex((s) => s.id === activeStyle);
		const next = stylePresets[(idx + 1) % stylePresets.length];
		selectStyle(next.id);
	}

	function cycleAccent() {
		const idx = accentPresets.findIndex((a) => a.id === activeAccentId);
		const next = accentPresets[(idx + 1) % accentPresets.length];
		selectAccent(next.id);
	}

	function triggerAction(label: string) {
		pushToast(label, `${activeStyleInfo.label} · ${activeAccent.label}`);
	}

	const commandItems = $derived<CommandItem[]>([
		...stylePresets.map((s) => ({
			id: `style-${s.id}`,
			group: 'STYLE',
			label: `Switch to ${s.label}`,
			action: () => selectStyle(s.id)
		})),
		...accentPresets.map((a) => ({
			id: `accent-${a.id}`,
			group: 'ACCENT',
			label: `Set Accent: ${a.label}`,
			action: () => selectAccent(a.id)
		})),
		{
			id: 'toggle-tilt',
			group: 'PHYSICS',
			label: enableTilt ? 'Disable 3D Tilt' : 'Enable 3D Tilt',
			action: () => {
				enableTilt = !enableTilt;
				pushToast(enableTilt ? '3D Tilt Enabled' : '3D Tilt Disabled');
			}
		},
		{
			id: 'toggle-aura',
			group: 'OPTICS',
			label: enableAura ? 'Disable Cursor Aura' : 'Enable Cursor Aura',
			action: () => {
				enableAura = !enableAura;
				pushToast(enableAura ? 'Cursor Aura Enabled' : 'Cursor Aura Disabled');
			}
		}
	]);

	const dockActions = $derived<DockAction[]>([
		{
			id: 'cmd',
			label: 'Command',
			badge: '⌘K',
			onclick: () => (commandOpen = true)
		},
		{
			id: 'style',
			label: activeStyleInfo.label,
			onclick: cycleStyle
		},
		{
			id: 'accent',
			label: activeAccent.label,
			onclick: cycleAccent
		},
		{
			id: 'toast',
			label: 'Pulse Toast',
			onclick: () => pushToast('Iridcury Optical Pulse', `Angle ${telemetry.angle}°`)
		}
	]);
</script>

<!-- Hidden SVG Displacement Filter for Ferrofluid Silver Style -->
<svg class="sr-svg" aria-hidden="true" width="0" height="0">
	<defs>
		<filter id="nimeko-ferro-ripple" x="-15%" y="-15%" width="130%" height="130%">
			<feTurbulence
				type="fractalNoise"
				baseFrequency="0.018 0.024"
				numOctaves="2"
				seed="7"
				result="noise"
			/>
			<feDisplacementMap
				in="SourceGraphic"
				in2="noise"
				scale="34"
				xChannelSelector="R"
				yChannelSelector="G"
			/>
		</filter>
	</defs>
</svg>

<div
	class="page"
	data-style={activeStyle}
	style:--holo-intensity={iridescence}
	style:--accent-hue={activeAccent.hue}
	style:--accent-chroma={activeAccent.chroma}
>
	<CursorAura enabled={enableAura} />
	<HoloCommand bind:open={commandOpen} items={commandItems} />
	<HoloToast {toasts} ondismiss={dismissToast} />
	<HoloDock actions={dockActions} />

	<!-- Ambient Hero Header -->
	<header class="hero">
		{#if enableAmbient}
			<MercuryCanvas
				intensity={iridescence}
				accentRgb={activeAccent.rgb}
				styleMode={activeStyle}
			/>
		{/if}

		<div class="shell hero-inner stack" style:--stack-gap="var(--space-6)">
			<nav class="row topbar">
				<div class="cluster" style:--cluster-gap="var(--space-3)">
					<span class="brand-mark" aria-hidden="true"></span>
					<span class="fw-bold type-md">Nimeko</span>
					<HoloBadge variant="prism">Iridcury v0.4</HoloBadge>
				</div>

				<div class="cluster">
					<HoloPopover id="nimeko-specs" triggerLabel="Optical Spec">
						<div class="stack" style:--stack-gap="var(--space-3)">
							<span class="type-xs mono subtle">NATIVE HTML [POPOVER]</span>
							<h4 class="type-md fw-semibold">Nimeko · Iridcury Spec</h4>
							<p class="type-sm muted">
								Zero borders, zero dividers, white-first sculpted elevation, single OKLCH accent
								hue, and native browser top-layer popovers.
							</p>
							<div class="cluster">
								<HoloBadge variant="live">{activeStyleInfo.label}</HoloBadge>
								<HoloBadge variant="mercury">Hue {activeAccent.hue}°</HoloBadge>
							</div>
						</div>
					</HoloPopover>

					<HoloButton variant="mercury" size="sm" onclick={() => (commandOpen = true)}>
						Command <span class="mono subtle">⌘K</span>
					</HoloButton>
				</div>
			</nav>

			<div class="hero-copy stack" style:--stack-gap="var(--space-5)">
				<div class="cluster">
					<HoloBadge variant="mercury">Zero Borders &amp; Dividers</HoloBadge>
					<HoloBadge variant="chrome">White + Black + 1 Accent</HoloBadge>
					<HoloBadge variant="live">Spring Physics</HoloBadge>
				</div>

				<h1 class="type-display fw-bold">
					<span class="holo-text">Nimeko</span><br />
					Iridcury UI System
				</h1>

				<p class="type-md muted hero-lead">
					{activeStyleInfo.tagline}
				</p>

				<div class="cluster" style:--cluster-gap="var(--space-3)">
					<HoloButton variant="chrome" size="lg" onclick={() => (commandOpen = true)}>
						Open Command ⌘K
					</HoloButton>
					<HoloButton variant="prism" size="lg" onclick={() => triggerAction('Accent Pulse')}>
						Accent Action
					</HoloButton>
					<HoloButton variant="mercury" size="lg" onclick={cycleStyle}>
						Cycle Style
					</HoloButton>
				</div>
			</div>
		</div>
	</header>

	<!-- Main Interactive Playground -->
	<main class="shell main-content stack" style:--stack-gap="var(--space-10)">
		<!-- Live Optical Style, Material & Single-Accent Tuning Bar -->
		<section aria-label="Optical style controls">
			<MercuryCard material="glass" elevation="floating" padding="md">
				<div class="stack" style:--stack-gap="var(--space-5)">
					<!-- Row 1: 6 Switchable UI Styles + Live Telemetry -->
					<div class="row" style="flex-wrap: wrap;">
						<div class="stack" style:--stack-gap="var(--space-2)">
							<span class="type-xs mono subtle">IRIDCURY OPTICAL STYLE</span>
							<div class="cluster" style:--cluster-gap="var(--space-2)">
								{#each stylePresets as style (style.id)}
									<button
										type="button"
										class="style-chip"
										data-active={activeStyle === style.id ? '' : undefined}
										onclick={() => selectStyle(style.id)}
									>
										{style.label}
									</button>
								{/each}
							</div>
						</div>

						<!-- Live Tabular Telemetry -->
						<div class="telemetry-strip mono">
							<div class="telemetry-cell">
								<span class="subtle">ANGLE</span>
								<span class="fw-semibold">{telemetry.angle.toFixed(1)}°</span>
							</div>
							<div class="telemetry-cell">
								<span class="subtle">LIGHT</span>
								<span class="fw-semibold">{telemetry.x}% · {telemetry.y}%</span>
							</div>
							<div class="telemetry-cell">
								<span class="subtle">TILT</span>
								<span class="fw-semibold">{telemetry.tiltX}° / {telemetry.tiltY}°</span>
							</div>
						</div>
					</div>

					<!-- Row 2: Gliding Tabs, Single Accent & Switches -->
					<div class="controls-bar">
						<div class="stack" style:--stack-gap="var(--space-2)">
							<span class="type-xs mono subtle">SURFACE VARIANT (SPRING GLIDE)</span>
							<HoloTabs
								items={materialTabs}
								value={activeMaterial}
								onchange={handleMaterialChange}
							/>
						</div>

						<div class="stack" style:--stack-gap="var(--space-2)">
							<span class="type-xs mono subtle">SINGLE ACCENT COLOR</span>
							<div class="cluster" style:--cluster-gap="var(--space-2)">
								{#each accentPresets as preset (preset.id)}
									<button
										type="button"
										class="accent-chip"
										data-active={activeAccentId === preset.id ? '' : undefined}
										onclick={() => selectAccent(preset.id)}
									>
										<span
											class="accent-chip-dot"
											style:background={`rgb(${preset.rgb.join(',')})`}
										></span>
										<span>{preset.label}</span>
									</button>
								{/each}
							</div>
						</div>

						<div class="cluster" style:--cluster-gap="var(--space-5)">
							<HoloSwitch bind:checked={enableTilt} label="3D Tilt" />
							<HoloSwitch bind:checked={enableAura} label="Aura" />
							<HoloSwitch bind:checked={enableAmbient} label="Canvas" />

							<label class="slider-control">
								<span class="type-xs mono subtle">
									SHEEN {Math.round(iridescence * 100)}%
								</span>
								<input
									type="range"
									min="0.2"
									max="1.2"
									step="0.05"
									bind:value={iridescence}
									class="mercury-range"
								/>
							</label>
						</div>
					</div>
				</div>
			</MercuryCard>
		</section>

		<!-- Optical Surfaces -->
		<section class="stack" style:--stack-gap="var(--space-5)">
			<div class="row">
				<div class="stack" style:--stack-gap="var(--space-1)">
					<h2 class="type-xl fw-bold">{activeStyleInfo.label} Surfaces</h2>
					<p class="type-sm muted">
						Flat, borderless cards separated purely by tone and pointer-reactive optics—elevation is
						reserved for inputs.
					</p>
				</div>
				<HoloBadge variant="mercury">{activeStyle.toUpperCase()}</HoloBadge>
			</div>

			<div class="grid-auto" style:--grid-min="19rem">
				<MercuryCard
					material={activeMaterial}
					elevation="recessed"
					tilt={enableTilt}
					padding="lg"
					onTelemetry={(t) => (telemetry = t)}
				>
					<div class="stack" style:--stack-gap="var(--space-4)">
						<div class="row">
							<HoloBadge variant="mercury">Tier 0 · Recessed</HoloBadge>
							<span class="type-xs mono subtle">WELL</span>
						</div>
						<h3 class="type-lg fw-semibold">Inset Ceramic Well</h3>
						<p class="type-sm muted">
							Carved into the canvas using soft inset shadows—ideal for input groups, secondary
							trays, and quiet metadata without drawing a single line.
						</p>
						<div class="cluster">
							<HoloButton
								variant="mercury"
								size="sm"
								onclick={() => triggerAction('Calibrate Recessed')}
							>
								Calibrate
							</HoloButton>
							<HoloButton variant="ghost" size="sm" onclick={() => triggerAction('Inspect Well')}>
								Inspect
							</HoloButton>
						</div>
					</div>
				</MercuryCard>

				<MercuryCard
					material="prism"
					elevation="surface"
					tilt={enableTilt}
					padding="lg"
					onTelemetry={(t) => (telemetry = t)}
				>
					<div class="stack" style:--stack-gap="var(--space-4)">
						<div class="row">
							<HoloBadge variant="chrome">Tier 1 · Surface</HoloBadge>
							<span class="type-xs mono subtle">SLAB</span>
						</div>
						<h3 class="type-lg fw-semibold">Primary Iridcury Slab</h3>
						<p class="type-sm muted">
							Balanced ambient occlusion tinted subtly with your single accent hue. Click any
							button to see the magnetic pull, glint sweep, and caustic ripple.
						</p>
						<div class="cluster">
							<HoloButton
								variant="prism"
								size="sm"
								onclick={() => triggerAction('Trigger Foil')}
							>
								Trigger Foil
							</HoloButton>
						</div>
					</div>
				</MercuryCard>

				<MercuryCard
					material="glass"
					elevation="floating"
					tilt={enableTilt}
					padding="lg"
					onTelemetry={(t) => (telemetry = t)}
				>
					<div class="stack" style:--stack-gap="var(--space-4)">
						<div class="row">
							<HoloBadge variant="live">Tier 2 · Floating</HoloBadge>
							<span class="type-xs mono subtle">OVERLAY</span>
						</div>
						<h3 class="type-lg fw-semibold">Elevated Optical Glass</h3>
						<p class="type-sm muted">
							High-elevation floating depth used by <code class="mono">⌘K</code> command palettes,
							toasts, native popovers, and the bottom dock.
						</p>
						<div class="cluster">
							<HoloButton
								variant="chrome"
								size="sm"
								onclick={() => (commandOpen = true)}
							>
								Launch ⌘K
							</HoloButton>
						</div>
					</div>
				</MercuryCard>
			</div>
		</section>

		<!-- Interactive Form & Palette Inspector -->
		<section class="grid-auto" style:--grid-min="22rem">
			<MercuryCard
				material={activeMaterial}
				tilt={enableTilt}
				padding="lg"
				onTelemetry={(t) => (telemetry = t)}
			>
				<div class="stack" style:--stack-gap="var(--space-5)">
					<div class="stack" style:--stack-gap="var(--space-1)">
						<span class="type-xs mono subtle">PRIMITIVE · INPUT &amp; ACTIONS</span>
						<h3 class="type-lg fw-semibold">Iridcury Controls</h3>
					</div>

					<HoloInput
						label="Command or Optical Preset"
						placeholder="e.g. nimeko-purple..."
						hint="Focus to activate the borderless ambient glow."
						bind:value={promptValue}
					/>

					<div class="cluster">
						<HoloButton
							variant="chrome"
							onclick={() =>
								triggerAction(promptValue.trim() ? `Apply: ${promptValue}` : 'Apply Preset')}
						>
							Apply Preset
						</HoloButton>
						<HoloButton variant="mercury" onclick={() => (promptValue = '')}>Reset</HoloButton>
					</div>
				</div>
			</MercuryCard>

			<MercuryCard
				material={activeMaterial}
				tilt={enableTilt}
				padding="lg"
				onTelemetry={(t) => (telemetry = t)}
			>
				<div class="stack" style:--stack-gap="var(--space-5)">
					<div class="stack" style:--stack-gap="var(--space-1)">
						<span class="type-xs mono subtle">TOKENS · WHITE-FIRST + SINGLE ACCENT</span>
						<h3 class="type-lg fw-semibold">Active Palette</h3>
					</div>

					<div class="swatch-grid">
						{#each swatches as swatch (swatch.token)}
							<div class="swatch-item">
								<div class="swatch-chip" style:background={`var(${swatch.token})`}></div>
								<div class="stack" style:--stack-gap="0.1rem">
									<span class="type-xs fw-semibold">{swatch.name}</span>
									<code class="type-xs mono subtle">{swatch.token}</code>
								</div>
							</div>
						{/each}
					</div>
				</div>
			</MercuryCard>
		</section>
	</main>
</div>

<style>
	.sr-svg {
		position: absolute;
		width: 0;
		height: 0;
		pointer-events: none;
	}

	.page {
		position: relative;
		min-height: 100dvh;
		padding-bottom: 7.5rem;
		transition:
			background var(--duration-slow) var(--ease-mercury),
			color var(--duration-med) var(--ease-mercury);
	}

	.hero {
		position: relative;
		overflow: hidden;
		background: linear-gradient(
			180deg,
			color-mix(in oklab, var(--bg-mercury-2) 65%, transparent) 0%,
			var(--bg-void) 100%
		);
	}

	.hero-inner {
		position: relative;
		z-index: 2;
		padding-block: var(--space-6) var(--space-12);
	}

	.topbar {
		padding-bottom: var(--space-4);
	}

	.brand-mark {
		width: 1.45rem;
		height: 1.45rem;
		border-radius: var(--radius-xs);
		background: linear-gradient(
			135deg,
			oklch(0.14 0 0) 0%,
			var(--accent) 58%,
			var(--accent-bright) 100%
		);
		box-shadow: 0 6px 16px -4px color-mix(in oklab, var(--accent) 45%, transparent);
	}

	.hero-copy {
		max-width: 44rem;
		padding-top: var(--space-4);
	}

	.hero-lead {
		max-width: 38rem;
	}

	.main-content {
		position: relative;
		z-index: 2;
		padding-top: var(--space-8);
	}

	.controls-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-5);
	}

	.telemetry-strip {
		display: inline-flex;
		align-items: center;
		gap: var(--space-4);
		padding: 0.55rem 0.9rem;
		border-radius: var(--radius-control);
		background: var(--bg-obsidian);
		font-variant-numeric: tabular-nums;
		font-size: 0.72rem;
	}

	.telemetry-cell {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.style-chip,
	.accent-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.42rem;
		height: 2.05rem;
		padding-inline: 0.78rem;
		border-radius: var(--radius-control);
		border: 0;
		font-size: 0.8rem;
		font-weight: 550;
		color: var(--fg-secondary);
		background: var(--bg-obsidian);
		transition:
			color var(--duration-fast) var(--ease-mercury),
			background var(--duration-fast) var(--ease-mercury),
			box-shadow var(--duration-fast) var(--ease-mercury);
	}

	.style-chip:hover,
	.accent-chip:hover {
		color: var(--fg-primary);
		background: var(--bg-mercury-3);
	}

	.style-chip[data-active],
	.accent-chip[data-active] {
		color: var(--fg-primary);
		background: color-mix(in oklab, var(--accent) 18%, var(--bg-mercury-2));
		box-shadow: 0 8px 20px -10px color-mix(in oklab, var(--accent) 60%, transparent);
	}

	.accent-chip-dot {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 2px;
	}

	.slider-control {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		min-width: 9rem;
	}

	.mercury-range {
		accent-color: var(--accent);
		cursor: pointer;
	}

	.swatch-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		gap: var(--space-3);
	}

	.swatch-item {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-3);
		border-radius: var(--radius-control);
		background: var(--bg-obsidian);
	}

	.swatch-chip {
		width: 1.65rem;
		height: 1.65rem;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
		box-shadow: 0 2px 6px oklch(0 0 0 / 0.1);
	}

	code {
		font-size: 0.86em;
		color: var(--fg-primary);
	}
</style>
