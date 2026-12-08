<script lang="ts">
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { getAppState } from "#lib/state.svelte.js";

	const appState = getAppState();

	let showToken = $state(false);
	let saved = $state(false);
	let urlDraft = $state(appState.url);
	let tokenDraft = $state(appState.token);
	let saveTimeout: ReturnType<typeof setTimeout> | undefined;

	let hasChanges = $derived(
		urlDraft.trim() !== appState.url || tokenDraft.trim() !== appState.token
	);

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		appState.url = urlDraft.trim();
		appState.token = tokenDraft.trim();

		saved = true;
		clearTimeout(saveTimeout);
		saveTimeout = setTimeout(() => {
			saved = false;
		}, 2000);
	}

	function handleReset() {
		urlDraft = "";
		tokenDraft = "";
		appState.url = "";
		appState.token = "";
		saved = false;
		void goto(resolve("/"));
	}
</script>

<form onsubmit={handleSubmit} class="flex max-w-md flex-col gap-3">
	<h2 class="text-sm font-semibold text-neutral-100">connection settings</h2>

	<div class="flex flex-col gap-1">
		<label for="api-url" class="text-xs font-medium text-neutral-300">server url</label>
		<input
			id="api-url"
			type="url"
			placeholder="https://api.example.com"
			bind:value={urlDraft}
			required
			class="rounded border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
		/>
	</div>

	<div class="flex flex-col gap-1">
		<label for="api-token" class="text-xs font-medium text-neutral-300">api token</label>
		<div class="flex gap-1.5">
			<input
				id="api-token"
				type={showToken ? "text" : "password"}
				placeholder="enter your access token"
				bind:value={tokenDraft}
				autocomplete="off"
				data-1p-ignore
				data-lpignore="true"
				data-bwignore
				data-form-type="other"
				required
				class="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
			/>
			<button
				type="button"
				onclick={() => (showToken = !showToken)}
				aria-label={showToken ? "hide token" : "show token"}
				class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-700"
			>
				{showToken ? "hide" : "show"}
			</button>
		</div>
	</div>

	<div class="flex items-center gap-2 pt-0.5">
		<button
			type="submit"
			class="rounded border border-neutral-600 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
		>
			{hasChanges ? "save*" : "save"}
		</button>
		<button
			type="button"
			onclick={handleReset}
			class="rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800"
		>
			clear
		</button>
		{#if saved}
			<span class="text-xs text-emerald-400" role="status">saved</span>
		{/if}
	</div>
</form>
