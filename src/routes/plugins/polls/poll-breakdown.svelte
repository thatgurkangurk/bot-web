<script lang="ts">
	import VoteBar from "#lib/components/vote-bar.svelte";
	import type { PollStatus } from "./types.js";

	interface Props {
		poll: PollStatus;
		guildName?: string;
		formatTime: (iso: string) => string;
		onClose: () => void;
	}

	let { poll, guildName, formatTime, onClose }: Props = $props();

	let totalVotes = $derived(poll.yes_votes + poll.no_votes);
</script>

<div class="flex flex-col gap-4 rounded-lg border border-neutral-700 bg-neutral-900/70 p-4">
	<div class="flex items-start justify-between gap-3">
		<div>
			<div class="flex items-center gap-2">
				<h2 class="text-sm font-semibold text-neutral-100">poll breakdown</h2>
				<span class="text-xs text-neutral-400">#{poll.message_id}</span>
			</div>
			<p class="mt-1 text-sm font-medium text-neutral-100">
				{poll.question.toLowerCase()}
			</p>
			{#if poll.description}
				<p class="mt-0.5 text-xs text-neutral-400">
					{poll.description.toLowerCase()}
				</p>
			{/if}
		</div>

		<button
			type="button"
			onclick={onClose}
			class="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
		>
			close
		</button>
	</div>

	<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400">
		{#if guildName}
			<span>in {guildName.toLowerCase()}</span>
		{/if}
		<span>by {poll.author_name.toLowerCase()}</span>
		<span>status: {poll.is_closed ? "closed" : "open"}</span>
		<span>ends {formatTime(poll.end_time)}</span>
		<span>{totalVotes} {totalVotes === 1 ? "vote" : "votes"}</span>
	</div>

	<VoteBar yes={poll.yes_votes} no={poll.no_votes} />

	<div class="grid gap-3 sm:grid-cols-2">
		<div class="rounded border border-neutral-800 bg-neutral-950/70 p-3">
			<h3 class="text-xs font-semibold text-emerald-400">
				yes ({poll.yes_voters.length})
			</h3>
			{#if poll.yes_voters.length === 0}
				<p class="mt-1 text-xs text-neutral-500">no votes yet</p>
			{:else}
				<ul class="mt-1.5 space-y-1 text-xs text-neutral-200">
					{#each poll.yes_voters as voter (voter.user_id)}
						<li class="flex items-center justify-between gap-2">
							<span>{voter.display_name.toLowerCase()}</span>
							<span class="text-[11px] text-neutral-500">{voter.user_id}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<div class="rounded border border-neutral-800 bg-neutral-950/70 p-3">
			<h3 class="text-xs font-semibold text-red-400">
				no ({poll.no_voters.length})
			</h3>
			{#if poll.no_voters.length === 0}
				<p class="mt-1 text-xs text-neutral-500">no votes yet</p>
			{:else}
				<ul class="mt-1.5 space-y-1 text-xs text-neutral-200">
					{#each poll.no_voters as voter (voter.user_id)}
						<li class="flex items-center justify-between gap-2">
							<span>{voter.display_name.toLowerCase()}</span>
							<span class="text-[11px] text-neutral-500">{voter.user_id}</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
</div>
