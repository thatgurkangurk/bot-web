<script lang="ts">
	import { getAppState } from "#lib/state.svelte.js";
	import { authHeaders, buildApiUrl, fetchZod } from "#lib/api.js";
	import Notice from "#lib/components/notice.svelte";
	import SectionCard from "#lib/components/section-card.svelte";
	import MessageForm from "./message-form.svelte";
	import {
		MessageInputSchema,
		MessageResponseSchema,
		type MessagePayload,
		type SentMessageLog,
	} from "./types.js";

	const appState = getAppState();

	let channelIdInput = $state("");
	let replyToIdInput = $state("");
	let messageInput = $state("");

	let sending = $state(false);
	let formError = $state<string | null>(null);
	let statusMessage = $state<string | null>(null);
	let history = $state<SentMessageLog[]>([]);

	let hasUrl = $derived(Boolean(appState.url.trim()));
	let activeError = $derived(!hasUrl ? "set a server url in settings first" : null);

	async function handleSend() {
		formError = null;
		statusMessage = null;
		if (!hasUrl) return;

		const parsed = MessageInputSchema.safeParse({
			channelId: channelIdInput,
			message: messageInput,
			replyToId: replyToIdInput,
		});

		if (!parsed.success) {
			formError = parsed.error.issues[0]?.message ?? "invalid input";
			return;
		}

		const { channelId, message, replyToId } = parsed.data;
		const payload: MessagePayload = {
			channel_id: channelId,
			message,
		};
		if (replyToId.length > 0) {
			payload.reply_to_id = replyToId;
		}

		sending = true;
		try {
			const url = buildApiUrl(appState.url, "/api/messages");
			const res = await fetchZod(url, MessageResponseSchema, {
				method: "POST",
				headers: authHeaders(appState.token, true),
				body: JSON.stringify(payload),
			});

			if (!res.success) {
				throw new Error(res.message.toLowerCase() || "message failed to send");
			}

			history = [
				{
					id: crypto.randomUUID(),
					channel_id: channelId,
					message,
					reply_to_id: replyToId.length > 0 ? replyToId : null,
					sent_at: new Date()
						.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
						.toLowerCase(),
				},
				...history.slice(0, 9),
			];

			messageInput = "";
			replyToIdInput = "";
			statusMessage = res.message.toLowerCase();
		} catch (err) {
			formError = err instanceof Error ? err.message.toLowerCase() : "failed to send message";
		} finally {
			sending = false;
		}
	}
</script>

<section class="flex max-w-3xl flex-col gap-5">
	<div>
		<h1 class="text-xl font-semibold text-neutral-100">message</h1>
	</div>

	<MessageForm
		bind:channelId={channelIdInput}
		bind:message={messageInput}
		bind:replyToId={replyToIdInput}
		{sending}
		disabled={!hasUrl}
		{formError}
		onSubmit={() => void handleSend()}
	/>

	<Notice variant="error" message={activeError} />
	<Notice variant="status" message={statusMessage} />

	<SectionCard title="recent messages" meta={`${history.length}`}>
		{#if history.length === 0}
			<p class="text-xs text-neutral-500">nothing sent yet this session</p>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each history as item (item.id)}
					<li
						class="flex flex-col gap-1 rounded border border-neutral-800/80 bg-neutral-950/70 p-3 text-xs text-neutral-200"
					>
						<p class="text-neutral-100">{item.message}</p>
						<div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500">
							<span>channel {item.channel_id}</span>
							{#if item.reply_to_id}
								<span>replying to {item.reply_to_id}</span>
							{/if}
							<span>{item.sent_at}</span>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</SectionCard>
</section>
