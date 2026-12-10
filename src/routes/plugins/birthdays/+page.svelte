<script lang="ts">
	import Notice from "#lib/components/notice.svelte";
	import { BirthdaysState } from "./state.svelte.js";
	import { daysUntilBirthday, formatBirthdate, formatCountdown } from "./types.js";

	const state = new BirthdaysState();
</script>

<section class="flex max-w-3xl flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold text-neutral-100">birthdays</h1>
		</div>

		<button
			type="button"
			onclick={() => void state.refresh()}
			disabled={state.loading || !state.selectedGuildId || !state.hasUrl}
			class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
		>
			{state.loading ? "refreshing..." : "refresh"}
		</button>
	</div>

	<div class="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4">
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between">
				<label for="birthday-guild-select" class="text-xs font-medium text-neutral-400">
					server
				</label>
				<button
					type="button"
					onclick={() => void state.reloadGuilds()}
					disabled={state.app.guildsLoading || !state.hasUrl}
					class="text-xs text-neutral-400 hover:text-neutral-200 disabled:opacity-50"
				>
					{state.app.guildsLoading ? "loading servers..." : "reload servers"}
				</button>
			</div>

			<select
				id="birthday-guild-select"
				bind:value={state.selectedGuildId}
				disabled={!state.hasUrl || state.app.guildsLoading || state.app.guilds.length === 0}
				class="rounded border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-neutral-500 focus:outline-none disabled:opacity-50"
			>
				{#if state.app.guilds.length === 0}
					<option value="">no servers available</option>
				{:else}
					{#each state.app.guilds as guild (guild.id)}
						<option value={guild.id}>{guild.name}</option>
					{/each}
				{/if}
			</select>
		</div>
	</div>

	<Notice variant="error" message={state.activeError} />
	<Notice variant="status" message={state.statusMessage} />

	<div class="flex flex-col gap-2 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4">
		<div class="flex items-center justify-between">
			<h2 class="text-sm font-medium text-neutral-200">saved birthdays</h2>
			<span class="text-xs text-neutral-400">{state.listLabel}</span>
		</div>

		{#if state.loading && state.birthdays.length === 0}
			<p class="py-6 text-center text-xs text-neutral-500">loading birthdays...</p>
		{:else if state.birthdays.length === 0}
			<p class="py-6 text-center text-xs text-neutral-500">no birthdays saved in this server yet</p>
		{:else}
			<ul class="divide-y divide-neutral-800/80">
				{#each state.birthdays as entry (entry.user_id)}
					{@const days = daysUntilBirthday(entry.birthdate)}
					<li class="flex items-center justify-between gap-3 py-2.5">
						<div class="flex min-w-0 items-center gap-3">
							{#if entry.avatar_url}
								<img
									src={entry.avatar_url}
									alt={entry.user_name}
									class="h-8 w-8 shrink-0 rounded-full bg-neutral-800 object-cover"
								/>
							{:else}
								<div
									class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs font-medium text-neutral-300"
								>
									{entry.user_name.slice(0, 1).toUpperCase()}
								</div>
							{/if}

							<div class="min-w-0">
								<p class="truncate text-sm font-medium text-neutral-100">
									{entry.user_name}
								</p>
								<p class="truncate font-mono text-[11px] text-neutral-500">
									{entry.user_id}
								</p>
							</div>
						</div>

						<div class="flex shrink-0 items-center gap-2 text-right">
							<span class="text-sm text-neutral-200">
								{formatBirthdate(entry.birthdate)}
							</span>
							{#if days !== null}
								<span
									class="rounded border px-2 py-0.5 text-[11px] {days === 0
										? 'border-pink-500/40 bg-pink-500/10 text-pink-300'
										: 'border-neutral-700 bg-neutral-800 text-neutral-400'}"
								>
									{formatCountdown(days)}
								</span>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
