<script lang="ts">
	import Notice from "#lib/components/notice.svelte";

	interface Props {
		channelId: string;
		message: string;
		replyToId: string;
		sending: boolean;
		disabled: boolean;
		formError: string | null;
		onSubmit: () => void;
	}

	let {
		channelId = $bindable(),
		message = $bindable(),
		replyToId = $bindable(),
		sending,
		disabled,
		formError,
		onSubmit,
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
	<div class="grid gap-3 sm:grid-cols-2">
		<div class="flex flex-col gap-1.5">
			<label for="channel-id" class="text-xs font-medium text-neutral-300">channel id</label>
			<input
				id="channel-id"
				type="text"
				inputmode="numeric"
				placeholder="123456789012345678"
				bind:value={channelId}
				required
				class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
			/>
		</div>

		<div class="flex flex-col gap-1.5">
			<label for="reply-to-id" class="text-xs font-medium text-neutral-300">
				reply to message id (optional)
			</label>
			<input
				id="reply-to-id"
				type="text"
				inputmode="numeric"
				placeholder="optional message snowflake"
				bind:value={replyToId}
				class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
			/>
		</div>
	</div>

	<div class="flex flex-col gap-1.5">
		<label for="message-body" class="text-xs font-medium text-neutral-300">message</label>
		<textarea
			id="message-body"
			rows="4"
			placeholder="say something in chat..."
			bind:value={message}
			required
			class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
		></textarea>
	</div>

	<Notice variant="error" message={formError} />

	<div class="flex items-center gap-2">
		<button
			type="submit"
			disabled={sending || disabled}
			class="rounded border border-neutral-600 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
		>
			{sending ? "sending..." : "send message"}
		</button>
	</div>
</form>
