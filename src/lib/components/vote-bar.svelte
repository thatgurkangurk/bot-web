<script lang="ts">
	interface Props {
		yes: number;
		no: number;
	}

	let { yes, no }: Props = $props();

	let total = $derived(yes + no);
	let yesPct = $derived(total === 0 ? 50 : Math.round((yes / total) * 100));
	let noPct = $derived(100 - yesPct);
</script>

<div class="flex flex-col gap-1.5">
	<div class="flex justify-between text-xs">
		<span class="text-emerald-400">yes {yes} ({yesPct}%)</span>
		<span class="text-red-400">no {no} ({noPct}%)</span>
	</div>
	<div class="flex h-2 w-full overflow-hidden rounded-full bg-neutral-800">
		{#if total > 0}
			<div class="bg-emerald-500/80" style="width: {yesPct}%"></div>
			<div class="bg-red-500/80" style="width: {noPct}%"></div>
		{/if}
	</div>
</div>
