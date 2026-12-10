<script lang="ts">
	import "./layout.css";
	import favicon from "#lib/assets/favicon.svg";
	import type { LayoutProps } from "./$types";
	import { goto } from "$app/navigation";
	import { page } from "$app/state";
	import { resolve } from "$app/paths";
	import { slide } from "svelte/transition";
	import { getAppState, initialiseState } from "#lib/state.svelte.js";
	import Settings from "#lib/components/settings.svelte";

	let { children }: LayoutProps = $props();

	initialiseState();
	const appState = getAppState();

	let unlocked = $derived(Boolean(appState.url.trim() && appState.token.trim()));
	let settingsOpen = $state(false);
	let autoOpenedForMissing = $state(false);

	const homeHref = resolve("/");

	const navItems = [
		{ name: "home", href: homeHref, lockedWhenMissing: false },
		{ name: "message", href: resolve("/plugins/message"), lockedWhenMissing: true },
		{ name: "8ball", href: resolve("/plugins/8ball"), lockedWhenMissing: true },
		{ name: "polls", href: resolve("/plugins/polls"), lockedWhenMissing: true },
		{ name: "birthdays", href: resolve("/plugins/birthdays"), lockedWhenMissing: true },
	];

	$effect(() => {
		if (!unlocked && !autoOpenedForMissing) {
			settingsOpen = true;
			autoOpenedForMissing = true;
		} else if (unlocked) {
			autoOpenedForMissing = false;
		}

		if (!unlocked && page.url.pathname !== homeHref) {
			void goto(homeHref);
		}
	});
</script>


<svelte:head>
	<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
	<meta name="theme-color" content="#0a0a0a" />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="dark min-h-dvh w-full bg-neutral-950 text-neutral-100">
	<header class="border-b border-neutral-800 bg-neutral-900/70 pt-[env(safe-area-inset-top)]">
		<div class="border-b border-neutral-800/80">
			<div class="mx-auto max-w-4xl px-4 py-2">
				<button
					type="button"
					aria-expanded={settingsOpen}
					aria-controls="settings-panel"
					onclick={() => (settingsOpen = !settingsOpen)}
					class="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors {!unlocked
						? 'bg-neutral-800/80 text-neutral-100 hover:bg-neutral-800'
						: 'text-neutral-300 hover:bg-neutral-800/60 hover:text-white'}"
				>
					<span class="flex items-center gap-2">
						<span>settings</span>
						{#if !unlocked}
							<span class="text-[11px] text-neutral-400">(missing url or token)</span>
						{/if}
					</span>
					<span class="text-neutral-400">{settingsOpen ? "hide" : "show"}</span>
				</button>

				{#if settingsOpen}
					<div
						id="settings-panel"
						in:slide={{ duration: 180 }}
						out:slide={{ duration: 140 }}
						class="mt-2 rounded-md border border-neutral-800 bg-neutral-900/80 p-4"
					>
						<Settings />
					</div>
				{/if}
			</div>
		</div>

		<nav aria-label="Plugins">
			<div class="mx-auto flex max-w-4xl items-center gap-1 overflow-x-auto px-4 py-2">
				{#each navItems as item (item.href)}
					{const isActive = $derived(
						item.href === homeHref
							? page.url.pathname === homeHref
							: page.url.pathname === item.href || page.url.pathname.startsWith(`${item.href}/`)
					)}
					{const isLocked = $derived(item.lockedWhenMissing && !unlocked)}

					{#if isLocked}
						<span
							aria-disabled="true"
							class="shrink-0 cursor-not-allowed rounded-md px-3 py-1.5 text-sm font-medium text-neutral-600 opacity-50"
						>
							{item.name}
						</span>
					{:else}
						<a
							href={item.href}
							aria-current={isActive ? "page" : undefined}
							class="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors {isActive
								? 'bg-neutral-800 text-white'
								: 'text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-200'}"
						>
							{item.name}
						</a>
					{/if}
				{/each}
			</div>
		</nav>
	</header>

	<main class="mx-auto max-w-4xl px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
		{@render children()}
	</main>
</div>

<style>
	:global(html),
	:global(body) {
		min-height: 100dvh;
		background-color: #0a0a0a; /* matches neutral-950 so rubber-band overscroll is dark */
		color: #f5f5f5;
		color-scheme: dark;
	}
</style>

