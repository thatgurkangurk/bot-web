<script lang="ts">
	import SectionCard from "#lib/components/section-card.svelte";

	interface Props {
		queue: string[];
		activeGuildId: string | null;
		loading: boolean;
		label?: string;
	}

	let { queue, activeGuildId, loading, label }: Props = $props();

	let meta = $derived(
		label ?? (activeGuildId ? `${queue.length} · server ${activeGuildId}` : `${queue.length}`)
	);
</script>

<SectionCard title="queued answers" {meta}>
	{#if loading && queue.length === 0}
		<p class="text-xs text-neutral-400">loading queue...</p>
	{:else if queue.length === 0}
		<p class="text-xs text-neutral-500">
			{activeGuildId
				? "nothing queued for this server"
				: "enter a server id and load or queue answers"}
		</p>
	{:else}
		<ol class="flex flex-col gap-1.5">
			{#each queue as item, idx (idx)}
				<li
					class="flex items-center justify-between gap-3 rounded border border-neutral-800/80 bg-neutral-950/70 px-3 py-2 text-xs text-neutral-200"
				>
					<div class="flex min-w-0 items-center gap-2.5">
						<span class="shrink-0 font-mono text-[11px] text-neutral-500">#{idx + 1}</span>
						<span class="truncate">{item}</span>
					</div>
					{#if idx === 0}
						<span
							class="shrink-0 rounded bg-emerald-950/80 px-1.5 py-0.5 text-[11px] font-medium text-emerald-300"
						>
							up next
						</span>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</SectionCard>
