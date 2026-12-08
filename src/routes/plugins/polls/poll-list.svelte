<script lang="ts">
	import SectionCard from "#lib/components/section-card.svelte";
	import type { PollFilter, PollItem } from "./types.js";

	interface Props {
		polls: PollItem[];
		guildNames: Record<string, string>;
		filter: PollFilter;
		selectedId: string | null;
		loading: boolean;
		loadingStatus: boolean;
		formatTime: (iso: string) => string;
		onSelect: (messageId: string) => void;
	}

	let {
		polls,
		guildNames,
		filter,
		selectedId,
		loading,
		loadingStatus,
		formatTime,
		onSelect,
	}: Props = $props();
</script>

<SectionCard title="{filter} polls" meta={`${polls.length}`}>
	{#if loading && polls.length === 0}
		<p class="text-xs text-neutral-400">loading polls...</p>
	{:else if polls.length === 0}
		<p class="text-xs text-neutral-500">
			no {filter === "all" ? "" : `${filter} `}polls found
		</p>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each polls as poll (poll.message_id)}
				{@const isSelected = selectedId === poll.message_id}
				{@const guildLabel = guildNames[poll.guild_id]?.toLowerCase() ?? poll.guild_id}
				<li>
					<button
						type="button"
						onclick={() => onSelect(poll.message_id)}
						disabled={loadingStatus}
						class="flex w-full flex-col gap-1.5 rounded border p-3 text-left transition-colors disabled:opacity-60 {isSelected
							? 'border-neutral-600 bg-neutral-800/80'
							: 'border-neutral-800/80 bg-neutral-950/70 hover:border-neutral-700 hover:bg-neutral-900/80'}"
					>
						<div class="flex items-start justify-between gap-3">
							<span class="text-sm font-medium text-neutral-100">
								{poll.question.toLowerCase()}
							</span>
							<span
								class="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium {poll.is_closed
									? 'bg-neutral-800 text-neutral-400'
									: 'bg-emerald-950/80 text-emerald-300'}"
							>
								{poll.is_closed ? "closed" : "open"}
							</span>
						</div>

						{#if poll.description}
							<p class="line-clamp-2 text-xs text-neutral-400">
								{poll.description.toLowerCase()}
							</p>
						{/if}

						<div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500">
							<span>{guildLabel}</span>
							<span>id {poll.message_id}</span>
							<span>ends {formatTime(poll.end_time)}</span>
						</div>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</SectionCard>
