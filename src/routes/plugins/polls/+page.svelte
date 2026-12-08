<script lang="ts">
	import { resource } from "runed";
	import { getAppState } from "#lib/state.svelte.js";
	import { authHeaders, buildApiUrl, fetchZod } from "#lib/api.js";
	import Notice from "#lib/components/notice.svelte";
	import PollControls from "./poll-controls.svelte";
	import PollList from "./poll-list.svelte";
	import PollBreakdown from "./poll-breakdown.svelte";
	import {
		MessageIdSchema,
		PollListSchema,
		PollStatusSchema,
		type PollFilter,
		type PollItem,
		type PollStatus,
	} from "./types.js";

	const appState = getAppState();

	let filter = $state<PollFilter>("active");
	let inspectedId = $state<string | null>(null);
	let messageIdInput = $state("");
	let formError = $state<string | null>(null);

	function formatTime(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
		return date
			.toLocaleString(undefined, {
				month: "short",
				day: "numeric",
				hour: "2-digit",
				minute: "2-digit",
			})
			.toLowerCase();
	}

	const pollsResource = resource(
		[() => appState.url.trim(), () => filter],
		async ([baseUrl, currentFilter], _, { signal }) => {
			if (!baseUrl) return [] as PollItem[];

			const url = buildApiUrl(baseUrl, "/plugins/polls", { filter: currentFilter });
			return fetchZod(url, PollListSchema, {
				method: "GET",
				headers: authHeaders(appState.token, false),
				signal,
			});
		}
	);

	const pollStatusResource = resource(
		[() => appState.url.trim(), () => inspectedId],
		async ([baseUrl, targetId], _, { signal }) => {
			if (!baseUrl || !targetId) return null as PollStatus | null;

			const url = buildApiUrl(baseUrl, `/plugins/polls/${encodeURIComponent(targetId)}`);
			return fetchZod(url, PollStatusSchema, {
				method: "GET",
				headers: authHeaders(appState.token, false),
				signal,
			});
		}
	);

	function selectPoll(rawMessageId: string) {
		formError = null;
		if (!appState.url.trim()) return;

		const parsedId = MessageIdSchema.safeParse(rawMessageId);
		if (!parsedId.success) {
			formError = parsedId.error.issues[0]?.message ?? "invalid message id";
			return;
		}

		messageIdInput = parsedId.data;
		inspectedId = parsedId.data;
	}

	let polls = $derived(pollsResource.current ?? []);
	let selectedPoll = $derived(inspectedId ? (pollStatusResource.current ?? null) : null);
	let hasUrl = $derived(Boolean(appState.url.trim()));
	let activeError = $derived(
		!hasUrl
			? "set a server url in settings first"
			: pollsResource.error
				? pollsResource.error.message.toLowerCase()
				: pollStatusResource.error
					? pollStatusResource.error.message.toLowerCase()
					: null
	);
</script>

<section class="flex max-w-3xl flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold text-neutral-100">polls</h1>
		</div>

		<button
			type="button"
			onclick={() => {
				void pollsResource.refetch();
				if (inspectedId) void pollStatusResource.refetch();
			}}
			disabled={pollsResource.loading || !hasUrl}
			class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
		>
			{pollsResource.loading ? "refreshing..." : "refresh"}
		</button>
	</div>

	<PollControls
		{filter}
		bind:messageIdInput
		loadingStatus={pollStatusResource.loading}
		disabled={!hasUrl}
		{formError}
		onFilterChange={(next: PollFilter) => {
			filter = next;
		}}
		onInspectSubmit={selectPoll}
	/>

	<Notice variant="error" message={activeError} />

	<PollList
		{polls}
		{filter}
		selectedId={selectedPoll?.message_id ?? null}
		loading={pollsResource.loading}
		loadingStatus={pollStatusResource.loading}
		{formatTime}
		onSelect={selectPoll}
	/>

	{#if selectedPoll}
		<PollBreakdown
			poll={selectedPoll}
			{formatTime}
			onClose={() => {
				inspectedId = null;
			}}
		/>
	{/if}
</section>
