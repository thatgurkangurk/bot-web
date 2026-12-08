<script lang="ts">
	import type { Snippet } from "svelte";

	interface Props {
		title: string;
		meta?: string;
		children: Snippet;
	}

	let { title, meta, children }: Props = $props();
</script>

<div class="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
	<div class="flex items-center justify-between gap-2">
		<h2 class="text-sm font-semibold text-neutral-200">{title}</h2>
		{#if meta}
			<span class="text-xs text-neutral-400">{meta}</span>
		{/if}
	</div>

	{@render children()}
</div>
