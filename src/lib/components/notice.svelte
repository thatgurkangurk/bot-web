<script lang="ts">
	interface Props {
		variant?: "error" | "status";
		message: string | null;
	}

	let { variant = "error", message }: Props = $props();
</script>

{#if message}
	{#if variant === "error"}
		<p
			class="rounded border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300"
			role="alert"
		>
			{message}
		</p>
	{:else}
		<p class="text-xs text-emerald-400" role="status">
			{message}
		</p>
	{/if}
{/if}
