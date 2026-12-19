<script lang="ts">
	import { onDestroy } from 'svelte';
	import type HlsType from 'hls.js';

	interface QualityOption {
		index: number;
		label: string;
	}

	interface Props {
		src: string;
		poster?: string;
		title?: string;
		badge?: string;
		startTime?: number;
		onprogress?: (time: number, duration: number) => void;
		onended?: () => void;
	}

	let {
		src,
		poster,
		title = '',
		badge = '',
		startTime = 0,
		onprogress,
		onended
	}: Props = $props();

	let containerEl = $state<HTMLDivElement | undefined>(undefined);
	let videoEl = $state<HTMLVideoElement | undefined>(undefined);
	let hlsInstance: HlsType | null = null;

	let playing = $state(false);
	let buffering = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);
	let bufferedEnd = $state(0);
	let volume = $state(0.9);
	let muted = $state(false);
	let playbackRate = $state(1);
	let isFullscreen = $state(false);
	let showControls = $state(true);
	let showSettings = $state(false);
	let errorMessage = $state('');
	let qualities = $state<QualityOption[]>([]);
	let activeQuality = $state(-1);
	let hoverTime = $state<number | null>(null);
	let hoverPercent = $state(0);

	let hideTimer: ReturnType<typeof setTimeout> | undefined;
	let lastSavedAt = 0;

	const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];

	const progressPercent = $derived(duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0);
	const bufferedPercent = $derived(duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0);

	function formatTime(sec: number): string {
		if (!Number.isFinite(sec) || sec < 0) return '0:00';
		const total = Math.floor(sec);
		const hrs = Math.floor(total / 3600);
		const mins = Math.floor((total % 3600) / 60);
		const secs = total % 60;
		if (hrs > 0) {
			return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
		}
		return `${mins}:${String(secs).padStart(2, '0')}`;
	}

	function destroyHls() {
		if (hlsInstance) {
			hlsInstance.destroy();
			hlsInstance = null;
		}
		qualities = [];
		activeQuality = -1;
	}

	async function attachSource(video: HTMLVideoElement, sourceUrl: string) {
		destroyHls();
		errorMessage = '';
		buffering = true;
		playing = false;
		currentTime = 0;
		duration = 0;
		bufferedEnd = 0;

		if (!sourceUrl) {
			video.removeAttribute('src');
			video.load();
			buffering = false;
			return;
		}

		const isHls = /\.m3u8(\?.*)?$/i.test(sourceUrl);

		if (isHls) {
			if (video.canPlayType('application/vnd.apple.mpegurl')) {
				video.src = sourceUrl;
				video.load();
			} else {
				const { default: Hls } = await import('hls.js');
				if (Hls.isSupported()) {
					hlsInstance = new Hls({ enableWorker: true });
					hlsInstance.loadSource(sourceUrl);
					hlsInstance.attachMedia(video);

					hlsInstance.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
						qualities = [
							{ index: -1, label: 'Auto' },
							...data.levels.map((level, index) => ({
								index,
								label: level.height ? `${level.height}p` : `L${index + 1}`
							}))
						];
						activeQuality = -1;
						if (startTime > 2) {
							video.currentTime = startTime;
						}
					});

					hlsInstance.on(Hls.Events.ERROR, (_evt, data) => {
						if (data.fatal) {
							errorMessage = 'Stream failed to load. Check the URL or try another source.';
							buffering = false;
						}
					});
				} else {
					errorMessage = 'HLS playback is not supported in this browser.';
					buffering = false;
				}
			}
		} else {
			video.src = sourceUrl;
			video.load();
		}
	}

	$effect(() => {
		const video = videoEl;
		const sourceUrl = src;
		if (!video) return;
		attachSource(video, sourceUrl);
	});

	$effect(() => {
		if (videoEl) {
			videoEl.volume = muted ? 0 : volume;
		}
	});

	$effect(() => {
		if (videoEl) {
			videoEl.playbackRate = playbackRate;
		}
	});

	onDestroy(() => {
		destroyHls();
		if (hideTimer) clearTimeout(hideTimer);
	});

	function scheduleHide() {
		showControls = true;
		if (hideTimer) clearTimeout(hideTimer);
		if (playing && !showSettings) {
			hideTimer = setTimeout(() => {
				showControls = false;
			}, 2600);
		}
	}

	function togglePlay() {
		const video = videoEl;
		if (!video || !src) return;
		if (video.paused) {
			video.play().catch(() => {
				errorMessage = 'Playback was blocked. Click play again to start.';
			});
		} else {
			video.pause();
		}
		scheduleHide();
	}

	function seekBy(delta: number) {
		const video = videoEl;
		if (!video || !duration) return;
		video.currentTime = Math.max(0, Math.min(duration, video.currentTime + delta));
		scheduleHide();
	}

	function handleSeekClick(e: MouseEvent) {
		const video = videoEl;
		const bar = e.currentTarget as HTMLDivElement;
		if (!video || !duration) return;
		const rect = bar.getBoundingClientRect();
		const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
		video.currentTime = ratio * duration;
		scheduleHide();
	}

	function handleSeekMove(e: MouseEvent) {
		if (!duration) return;
		const bar = e.currentTarget as HTMLDivElement;
		const rect = bar.getBoundingClientRect();
		const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
		hoverPercent = ratio * 100;
		hoverTime = ratio * duration;
	}

	function handleSeekLeave() {
		hoverTime = null;
	}

	function toggleMute() {
		muted = !muted;
		scheduleHide();
	}

	function handleVolumeChange(e: Event) {
		const next = Number((e.currentTarget as HTMLInputElement).value);
		volume = next;
		muted = next === 0;
	}

	function setSpeed(speed: number) {
		playbackRate = speed;
		showSettings = false;
		scheduleHide();
	}

	function setQuality(index: number) {
		activeQuality = index;
		if (hlsInstance) {
			hlsInstance.currentLevel = index;
		}
		showSettings = false;
		scheduleHide();
	}

	async function togglePiP() {
		const video = videoEl;
		if (!video) return;
		try {
			if (document.pictureInPictureElement) {
				await document.exitPictureInPicture();
			} else if (document.pictureInPictureEnabled) {
				await video.requestPictureInPicture();
			}
		} catch {
			// ignore unsupported PiP
		}
	}

	async function toggleFullscreen() {
		const el = containerEl;
		if (!el) return;
		try {
			if (document.fullscreenElement) {
				await document.exitFullscreen();
			} else {
				await el.requestFullscreen();
			}
		} catch {
			// ignore fullscreen errors
		}
	}

	function handleFullscreenChange() {
		isFullscreen = document.fullscreenElement === containerEl;
	}

	function handleKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

		if (e.key === ' ' || e.key.toLowerCase() === 'k') {
			e.preventDefault();
			togglePlay();
		} else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
			e.preventDefault();
			seekBy(-10);
		} else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
			e.preventDefault();
			seekBy(10);
		} else if (e.key.toLowerCase() === 'm') {
			e.preventDefault();
			toggleMute();
		} else if (e.key.toLowerCase() === 'f') {
			e.preventDefault();
			toggleFullscreen();
		} else if (e.key.toLowerCase() === 'p') {
			e.preventDefault();
			togglePiP();
		}
	}

	function onLoadedMetadata() {
		if (!videoEl) return;
		duration = videoEl.duration || 0;
		buffering = false;
		if (startTime > 2 && startTime < duration - 5) {
			videoEl.currentTime = startTime;
		}
	}

	function onTimeUpdate() {
		if (!videoEl) return;
		currentTime = videoEl.currentTime;
		if (videoEl.buffered.length > 0) {
			bufferedEnd = videoEl.buffered.end(videoEl.buffered.length - 1);
		}
		const now = Date.now();
		if (now - lastSavedAt > 2000) {
			lastSavedAt = now;
			onprogress?.(currentTime, duration);
		}
	}

	function onVideoError() {
		buffering = false;
		if (src) {
			errorMessage = 'Could not play this video source. Verify the URL supports CORS & MP4/HLS.';
		}
	}
</script>

<svelte:document onfullscreenchange={handleFullscreenChange} />

<div
	bind:this={containerEl}
	data-slot="nimeko-player"
	data-controls={showControls || !playing ? 'visible' : 'hidden'}
	class="player"
	role="region"
	aria-label={title ? `Video player for ${title}` : 'Video player'}
	tabindex="0"
	onmousemove={scheduleHide}
	onmouseleave={() => playing && !showSettings && (showControls = false)}
	onkeydown={handleKeydown}
>
	<!-- svelte-ignore a11y_media_has_caption -->
	<video
		bind:this={videoEl}
		{poster}
		playsinline
		preload="metadata"
		class="player-video"
		onclick={togglePlay}
		ondblclick={toggleFullscreen}
		onloadedmetadata={onLoadedMetadata}
		ontimeupdate={onTimeUpdate}
		onwaiting={() => (buffering = true)}
		onplaying={() => {
			buffering = false;
			playing = true;
			scheduleHide();
		}}
		onpause={() => {
			playing = false;
			showControls = true;
		}}
		onended={() => {
			playing = false;
			showControls = true;
			onended?.();
		}}
		onerror={onVideoError}
	></video>

	<!-- Top Title Overlay -->
	<div class="player-top">
		{#if title}
			<span class="type-sm fw-semibold player-title">{title}</span>
		{/if}
		{#if badge}
			<span class="player-badge mono">{badge}</span>
		{/if}
	</div>

	<!-- Center Play / Buffering / Error State -->
	{#if errorMessage}
		<div class="player-center-msg">
			<p class="type-sm fw-semibold">Playback Error</p>
			<p class="type-xs muted-light">{errorMessage}</p>
		</div>
	{:else if buffering && playing}
		<div class="player-spinner" aria-label="Buffering"></div>
	{:else if !playing}
		<button type="button" class="player-big-play" aria-label="Play video" onclick={togglePlay}>
			<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
				<path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z" />
			</svg>
		</button>
	{/if}

	<!-- Settings Popover (Speed & HLS Quality) -->
	{#if showSettings}
		<div class="player-settings">
			<div class="settings-group">
				<span class="type-xs mono subtle-light">SPEED</span>
				<div class="settings-row">
					{#each speeds as s (s)}
						<button
							type="button"
							class="settings-chip mono"
							data-active={playbackRate === s ? '' : undefined}
							onclick={() => setSpeed(s)}
						>
							{s}x
						</button>
					{/each}
				</div>
			</div>

			{#if qualities.length > 0}
				<div class="settings-group">
					<span class="type-xs mono subtle-light">QUALITY</span>
					<div class="settings-row">
						{#each qualities as q (q.index)}
							<button
								type="button"
								class="settings-chip mono"
								data-active={activeQuality === q.index ? '' : undefined}
								onclick={() => setQuality(q.index)}
							>
								{q.label}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}

	<!-- Bottom Controls Bar -->
	<div class="player-bottom">
		<!-- Seek Timeline -->
		<div
			class="seek-bar"
			role="slider"
			aria-label="Seek timeline"
			aria-valuemin={0}
			aria-valuemax={Math.floor(duration)}
			aria-valuenow={Math.floor(currentTime)}
			tabindex="0"
			onclick={handleSeekClick}
			onmousemove={handleSeekMove}
			onmouseleave={handleSeekLeave}
			onkeydown={(e) => {
				if (e.key === 'ArrowLeft') seekBy(-5);
				if (e.key === 'ArrowRight') seekBy(5);
			}}
		>
			{#if hoverTime !== null}
				<span class="seek-tooltip mono" style:left={`${hoverPercent}%`}>
					{formatTime(hoverTime)}
				</span>
			{/if}
			<div class="seek-track">
				<div class="seek-buffered" style:width={`${bufferedPercent}%`}></div>
				<div class="seek-progress" style:width={`${progressPercent}%`}></div>
				<div class="seek-thumb" style:left={`${progressPercent}%`}></div>
			</div>
		</div>

		<!-- Control Buttons -->
		<div class="controls-row">
			<div class="controls-left">
				<button type="button" class="ctrl-btn" onclick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
					{#if playing}
						<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
							<rect x="6" y="4" width="4" height="16" rx="1" />
							<rect x="14" y="4" width="4" height="16" rx="1" />
						</svg>
					{:else}
						<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
							<path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z" />
						</svg>
					{/if}
				</button>

				<button type="button" class="ctrl-btn mono ctrl-text" onclick={() => seekBy(-10)} aria-label="Rewind 10 seconds">
					-10
				</button>
				<button type="button" class="ctrl-btn mono ctrl-text" onclick={() => seekBy(10)} aria-label="Forward 10 seconds">
					+10
				</button>

				<div class="volume-wrap">
					<button type="button" class="ctrl-btn" onclick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
						{#if muted || volume === 0}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
								<path d="M11 5 6 9H2v6h4l5 4V5Z" />
								<path d="m22 9-6 6M16 9l6 6" />
							</svg>
						{:else}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
								<path d="M11 5 6 9H2v6h4l5 4V5Z" />
								<path d="M15.5 8.5a5 5 0 0 1 0 7" />
							</svg>
						{/if}
					</button>
					<input
						type="range"
						min="0"
						max="1"
						step="0.05"
						value={muted ? 0 : volume}
						oninput={handleVolumeChange}
						aria-label="Volume"
						class="volume-slider"
					/>
				</div>

				<span class="time-label mono">
					{formatTime(currentTime)} <span class="subtle-light">/ {formatTime(duration)}</span>
				</span>
			</div>

			<div class="controls-right">
				<button
					type="button"
					class="ctrl-btn mono ctrl-text"
					data-active={showSettings ? '' : undefined}
					onclick={() => (showSettings = !showSettings)}
					aria-label="Playback settings"
				>
					{playbackRate}x
				</button>

				<button type="button" class="ctrl-btn" onclick={togglePiP} aria-label="Picture in Picture">
					<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
						<rect x="2" y="4" width="20" height="16" rx="2" />
						<rect x="11" y="11" width="9" height="7" rx="1" fill="currentColor" stroke="none" />
					</svg>
				</button>

				<button type="button" class="ctrl-btn" onclick={toggleFullscreen} aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
					{#if isFullscreen}
						<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
						</svg>
					{:else}
						<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
						</svg>
					{/if}
				</button>
			</div>
		</div>
	</div>
</div>

<style>
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.player {
		position: relative;
		width: 100%;
		height: 100%;
		background: oklch(0.06 0 0);
		color: oklch(0.98 0 0);
		overflow: hidden;
		user-select: none;
		outline: none;
	}

	.player-video {
		width: 100%;
		height: 100%;
		display: block;
		object-fit: contain;
		cursor: pointer;
	}

	.player-top {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		padding: 0.9rem 1.1rem;
		background: linear-gradient(180deg, oklch(0 0 0 / 0.72) 0%, transparent 100%);
		pointer-events: none;
		transition: opacity var(--duration-med) var(--ease-mercury);
	}

	.player-title {
		text-shadow: 0 2px 10px oklch(0 0 0 / 0.65);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.player-badge {
		font-size: 0.68rem;
		padding: 0.22rem 0.5rem;
		border-radius: var(--radius-xs);
		background: oklch(1 0 0 / 0.14);
		backdrop-filter: blur(10px);
		white-space: nowrap;
	}

	.player-big-play {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		z-index: 4;
		width: 4.25rem;
		height: 4.25rem;
		border-radius: var(--radius-md);
		border: 0;
		display: grid;
		place-items: center;
		color: oklch(0.99 0 0);
		background: color-mix(in oklab, var(--accent) 82%, oklch(0.1 0 0 / 0.4));
		backdrop-filter: blur(14px);
		transition:
			transform 200ms var(--ease-spring),
			background var(--duration-fast) var(--ease-mercury);
	}

	.player-big-play:hover {
		transform: translate(-50%, -50%) scale(1.06);
		background: var(--accent);
	}

	.player-spinner {
		position: absolute;
		top: 50%;
		left: 50%;
		z-index: 4;
		width: 2.5rem;
		height: 2.5rem;
		margin: -1.25rem 0 0 -1.25rem;
		border-radius: 50%;
		border: 3px solid oklch(1 0 0 / 0.2);
		border-top-color: var(--accent-bright);
		animation: spin 0.75s linear infinite;
	}

	.player-center-msg {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		z-index: 4;
		text-align: center;
		padding: var(--space-4) var(--space-5);
		border-radius: var(--radius-md);
		background: oklch(0.08 0 0 / 0.85);
		backdrop-filter: blur(16px);
	}

	.muted-light {
		color: oklch(0.8 0 0);
	}

	.subtle-light {
		color: oklch(0.68 0 0);
	}

	.player-settings {
		position: absolute;
		right: 0.9rem;
		bottom: 4.5rem;
		z-index: 5;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		padding: 0.85rem;
		border-radius: var(--radius-md);
		background: oklch(0.1 0 0 / 0.92);
		backdrop-filter: blur(22px);
		min-width: 14rem;
	}

	.settings-group {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.settings-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}

	.settings-chip {
		font-size: 0.72rem;
		padding: 0.28rem 0.55rem;
		border-radius: var(--radius-xs);
		border: 0;
		color: oklch(0.82 0 0);
		background: oklch(1 0 0 / 0.08);
	}

	.settings-chip:hover {
		background: oklch(1 0 0 / 0.16);
	}

	.settings-chip[data-active] {
		color: oklch(0.99 0 0);
		background: var(--accent);
	}

	.player-bottom {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 1.5rem 0.95rem 0.75rem;
		background: linear-gradient(0deg, oklch(0 0 0 / 0.82) 0%, transparent 100%);
		transition: opacity var(--duration-med) var(--ease-mercury);
	}

	.player[data-controls='hidden'] .player-top,
	.player[data-controls='hidden'] .player-bottom {
		opacity: 0;
		pointer-events: none;
	}

	.seek-bar {
		position: relative;
		padding-block: 0.45rem;
		cursor: pointer;
	}

	.seek-tooltip {
		position: absolute;
		bottom: 1.35rem;
		transform: translateX(-50%);
		font-size: 0.68rem;
		padding: 0.18rem 0.42rem;
		border-radius: var(--radius-xs);
		background: oklch(0.1 0 0 / 0.92);
		color: oklch(0.98 0 0);
		pointer-events: none;
	}

	.seek-track {
		position: relative;
		height: 4px;
		border-radius: 2px;
		background: oklch(1 0 0 / 0.2);
		transition: height 120ms ease;
	}

	.seek-bar:hover .seek-track {
		height: 6px;
	}

	.seek-buffered {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: 2px;
		background: oklch(1 0 0 / 0.34);
	}

	.seek-progress {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: 2px;
		background: linear-gradient(90deg, var(--accent), var(--accent-bright));
	}

	.seek-thumb {
		position: absolute;
		top: 50%;
		width: 12px;
		height: 12px;
		border-radius: 3px;
		transform: translate(-50%, -50%) scale(0);
		background: oklch(1 0 0);
		transition: transform 120ms var(--ease-spring);
	}

	.seek-bar:hover .seek-thumb {
		transform: translate(-50%, -50%) scale(1);
	}

	.controls-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
	}

	.controls-left,
	.controls-right {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.ctrl-btn {
		height: 2rem;
		min-width: 2rem;
		padding-inline: 0.45rem;
		border-radius: var(--radius-xs);
		border: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: oklch(0.96 0 0);
		background: transparent;
		transition: background var(--duration-fast) ease;
	}

	.ctrl-btn:hover,
	.ctrl-btn[data-active] {
		background: oklch(1 0 0 / 0.14);
	}

	.ctrl-text {
		font-size: 0.72rem;
		font-weight: 600;
	}

	.volume-wrap {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
	}

	.volume-slider {
		width: 4.25rem;
		accent-color: var(--accent-bright);
		cursor: pointer;
	}

	.time-label {
		font-size: 0.72rem;
		padding-inline: 0.35rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
