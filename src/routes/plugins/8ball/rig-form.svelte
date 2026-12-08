<script lang="ts">
	import Notice from "#lib/components/notice.svelte";
	import type { GuildItem } from "#lib/state.svelte.js";

	interface Props {
		guilds: GuildItem[];
		guildsLoading: boolean;
		guildId: string;
		answer: string;
		extraAnswersText: string;
		pendingCount: number;
		loadingQueue: boolean;
		submitting: boolean;
		clearing: boolean;
		disabled: boolean;
		formError: string | null;
		onRefreshGuilds: () => void;
		onLoad: () => void;
		onSubmit: () => void;
		onClear: () => void;
	}

	let {
		guilds,
		guildsLoading,
		guildId = $bindable(),
		answer = $bindable(),
		extraAnswersText = $bindable(),
		pendingCount,
		loadingQueue,
		submitting,
		clearing,
		disabled,
		formError,
		onRefreshGuilds,
		onLoad,
		onSubmit,
		onClear,
	}: Props = $props();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit();
	}
</script>

<form
	onsubmit={handleSubmit}
	class="flex flex-col gap-4 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4"
>
	<div class="flex flex-col gap-1.5">
		<div class="flex items-center justify-between gap-2">
			<label for="guild-select" class="text-xs font-medium text-neutral-300">server</label>
			<button
				type="button"
				onclick={onRefreshGuilds}
				disabled={guildsLoading || disabled}
				class="text-[11px] text-neutral-400 hover:text-neutral-200 disabled:opacity-50"
			>
				{guildsLoading ? "syncing..." : "refresh servers"}
			</button>
		</div>

		<div class="flex gap-1.5">
			<select
				id="guild-select"
				bind:value={guildId}
				required
				disabled={disabled || (guildsLoading && guilds.length === 0)}
				class="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 disabled:opacity-50"
			>
				{#if guilds.length === 0}
					<option value="">
						{guildsLoading ? "loading servers..." : "no servers found"}
					</option>
				{:else}
					<option value="" disabled>pick a server...</option>
					{#each guilds as guild (guild.id)}
						<option value={guild.id}>
							{guild.name.toLowerCase()}{guild.owner ? " (owner)" : ""}
						</option>
					{/each}
				{/if}
			</select>

			<button
				type="button"
				onclick={onLoad}
				disabled={loadingQueue || disabled || !guildId}
				class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
			>
				{loadingQueue ? "..." : "load"}
			</button>
		</div>
	</div>

	<div class="flex flex-col gap-1.5">
		<label for="single-answer" class="text-xs font-medium text-neutral-300">
			next answer (optional)
		</label>
		<input
			id="single-answer"
			type="text"
			placeholder="without a doubt"
			bind:value={answer}
			class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
		/>
	</div>

	<div class="flex flex-col gap-1.5">
		<div class="flex items-center justify-between">
			<label for="extra-answers" class="text-xs font-medium text-neutral-300">
				more answers (one per line, optional)
			</label>
			{#if pendingCount > 0}
				<span class="text-[11px] text-neutral-400">{pendingCount} ready to queue</span>
			{/if}
		</div>
		<textarea
			id="extra-answers"
			rows="4"
			placeholder="ask again later&#10;signs point to yes"
			bind:value={extraAnswersText}
			class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
		></textarea>
	</div>

	<Notice variant="error" message={formError} />

	<div class="flex flex-wrap items-center gap-2">
		<button
			type="submit"
			disabled={submitting || pendingCount === 0 || disabled || !guildId}
			class="rounded border border-neutral-600 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
		>
			{submitting ? "queueing..." : pendingCount > 0 ? `queue (${pendingCount})` : "queue"}
		</button>
		<button
			type="button"
			onclick={onClear}
			disabled={clearing || disabled || !guildId}
			class="rounded border border-red-900/70 bg-red-950/50 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-950 disabled:opacity-50"
		>
			{clearing ? "clearing..." : "clear queue"}
		</button>
	</div>
</form>
