<script lang="ts">
	import Notice from "#lib/components/notice.svelte";
	import type { GuildItem } from "#lib/state.svelte.js";
	import { PollFilterSchema, type PollFilter } from "./types.js";

	interface Props {
		guilds: GuildItem[];
		guildsLoading: boolean;
		selectedGuildId: string;
		filter: PollFilter;
		messageIdInput: string;
		loadingStatus: boolean;
		disabled: boolean;
		formError: string | null;
		onRefreshGuilds: () => void;
		onGuildChange: (guildId: string) => void;
		onFilterChange: (next: PollFilter) => void;
		onInspectSubmit: (messageId: string) => void;
	}

	let {
		guilds,
		guildsLoading,
		selectedGuildId,
		filter,
		messageIdInput = $bindable(),
		loadingStatus,
		disabled,
		formError,
		onRefreshGuilds,
		onGuildChange,
		onFilterChange,
		onInspectSubmit,
	}: Props = $props();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onInspectSubmit(messageIdInput);
	}
</script>

<div class="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4">
	<div class="grid gap-3 sm:grid-cols-2">
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between gap-2">
				<label for="poll-guild-select" class="text-xs font-medium text-neutral-300">server</label>
				<button
					type="button"
					onclick={onRefreshGuilds}
					disabled={guildsLoading || disabled}
					class="text-[11px] text-neutral-400 hover:text-neutral-200 disabled:opacity-50"
				>
					{guildsLoading ? "syncing..." : "refresh servers"}
				</button>
			</div>

			<select
				id="poll-guild-select"
				value={selectedGuildId}
				onchange={(e) => onGuildChange(e.currentTarget.value)}
				disabled={disabled || (guildsLoading && guilds.length === 0)}
				class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-neutral-100 disabled:opacity-50"
			>
				<option value="">all servers</option>
				{#each guilds as guild (guild.id)}
					<option value={guild.id}>
						{guild.name.toLowerCase()}
					</option>
				{/each}
			</select>
		</div>

		<div class="flex flex-col gap-1.5">
			<span class="text-xs font-medium text-neutral-300">status</span>
			<div class="inline-flex rounded border border-neutral-800 bg-neutral-950 p-0.5">
				{#each PollFilterSchema.options as option (option)}
					<button
						type="button"
						onclick={() => onFilterChange(option)}
						class="flex-1 rounded px-2.5 py-1 text-xs font-medium transition-colors {filter ===
						option
							? 'bg-neutral-800 text-white'
							: 'text-neutral-400 hover:text-neutral-200'}"
					>
						{option}
					</button>
				{/each}
			</div>
		</div>
	</div>

	<form onsubmit={handleSubmit} class="flex flex-col gap-1.5">
		<label for="poll-message-id" class="text-xs font-medium text-neutral-300">
			jump to message id
		</label>
		<div class="flex gap-1.5">
			<input
				id="poll-message-id"
				type="text"
				inputmode="numeric"
				placeholder="message id..."
				bind:value={messageIdInput}
				class="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-neutral-100 placeholder:text-neutral-500"
			/>
			<button
				type="submit"
				disabled={loadingStatus || disabled}
				class="rounded border border-neutral-700 bg-neutral-800 px-2.5 py-1 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
			>
				{loadingStatus ? "..." : "inspect"}
			</button>
		</div>
		<Notice variant="error" message={formError} />
	</form>
</div>
