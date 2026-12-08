<script lang="ts">
	import Notice from "#lib/components/notice.svelte";
	import { PollFilterSchema, type PollFilter } from "./types.js";

	interface Props {
		filter: PollFilter;
		messageIdInput: string;
		loadingStatus: boolean;
		disabled: boolean;
		formError: string | null;
		onFilterChange: (next: PollFilter) => void;
		onInspectSubmit: (messageId: string) => void;
	}

	let {
		filter,
		messageIdInput = $bindable(),
		loadingStatus,
		disabled,
		formError,
		onFilterChange,
		onInspectSubmit,
	}: Props = $props();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onInspectSubmit(messageIdInput);
	}
</script>

<div class="grid gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4 sm:grid-cols-2">
	<div class="flex flex-col gap-1.5">
		<span class="text-xs font-medium text-neutral-300">filter</span>
		<div class="inline-flex rounded border border-neutral-800 bg-neutral-950 p-0.5">
			{#each PollFilterSchema.options as option (option)}
				<button
					type="button"
					onclick={() => onFilterChange(option)}
					class="flex-1 rounded px-2.5 py-1 text-xs font-medium transition-colors {filter === option
						? 'bg-neutral-800 text-white'
						: 'text-neutral-400 hover:text-neutral-200'}"
				>
					{option}
				</button>
			{/each}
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
