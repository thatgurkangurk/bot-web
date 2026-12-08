<script lang="ts">
	import { onMount } from "svelte";
	import { z } from "zod";
	import { getAppState } from "#lib/state.svelte.js";

	const appState = getAppState();

	const PollFilterSchema = z.enum(["active", "closed", "all"]);

	const PollItemResponseSchema = z.object({
		message_id: z.string().min(1),
		channel_id: z.string().min(1),
		guild_id: z.string().min(1),
		author_id: z.string().min(1),
		question: z.string(),
		description: z.string().nullable(),
		is_closed: z.boolean(),
		end_time: z.string(),
	});

	const PollListResponseSchema = z.array(PollItemResponseSchema);

	const PollVoterResponseSchema = z.object({
		user_id: z.string().min(1),
		display_name: z.string(),
	});

	const PollStatusResponseSchema = PollItemResponseSchema.extend({
		author_name: z.string(),
		author_avatar: z.string().nullable(),
		yes_votes: z.number().int().nonnegative(),
		no_votes: z.number().int().nonnegative(),
		yes_voters: z.array(PollVoterResponseSchema),
		no_voters: z.array(PollVoterResponseSchema),
	});

	const MessageIdSchema = z
		.string()
		.trim()
		.regex(/^-?\d+$/, "message id needs to be a valid integer");

	type PollFilter = z.infer<typeof PollFilterSchema>;
	type PollItemResponse = z.infer<typeof PollItemResponseSchema>;
	type PollStatusResponse = z.infer<typeof PollStatusResponseSchema>;

	let filter = $state<PollFilter>("active");
	let messageIdInput = $state("");

	let polls = $state<PollItemResponse[]>([]);
	let selectedPoll = $state<PollStatusResponse | null>(null);
	let loadingList = $state(false);
	let loadingStatus = $state(false);
	let errorMessage = $state<string | null>(null);
	let statusMessage = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let mounted = $state(false);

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

	function yesPercent(status: PollStatusResponse): number {
		const total = status.yes_votes + status.no_votes;
		if (total === 0) return 50;
		return Math.round((status.yes_votes / total) * 100);
	}

	function buildListEndpoint(currentFilter: PollFilter): string {
		const baseUrl = appState.url.trim().replace(/\/+$/, "");
		const params = new URLSearchParams({ filter: currentFilter });
		return `${baseUrl}/plugins/polls?${params.toString()}`;
	}

	function buildStatusEndpoint(messageId: string): string {
		const baseUrl = appState.url.trim().replace(/\/+$/, "");
		return `${baseUrl}/plugins/polls/${encodeURIComponent(messageId)}`;
	}

	function authHeaders(): HeadersInit {
		const headers: Record<string, string> = {};
		const token = appState.token.trim();
		if (token) {
			headers.Authorization = `Bearer ${token}`;
		}
		return headers;
	}

	async function parseErrorResponse(response: Response): Promise<string> {
		try {
			const data: unknown = await response.json();
			if (
				typeof data === "object" &&
				data !== null &&
				"message" in data &&
				typeof data.message === "string"
			) {
				return data.message.toLowerCase();
			}
		} catch {
			// ignore non-json error bodies
		}
		return `request failed (${response.status} ${response.statusText.toLowerCase()})`;
	}

	async function fetchPolls(showStatusToast = false) {
		errorMessage = null;
		if (showStatusToast) statusMessage = null;

		if (!appState.url.trim()) {
			polls = [];
			errorMessage = "set a server url in settings first";
			return;
		}

		loadingList = true;
		try {
			const res = await fetch(buildListEndpoint(filter), {
				method: "GET",
				headers: authHeaders(),
			});
			if (!res.ok) {
				throw new Error(await parseErrorResponse(res));
			}

			const rawJson: unknown = await res.json();
			const parsed = PollListResponseSchema.parse(rawJson);
			polls = parsed;
			if (showStatusToast) {
				statusMessage = `loaded ${parsed.length} ${parsed.length === 1 ? "poll" : "polls"}`;
			}
		} catch (err) {
			errorMessage = err instanceof Error ? err.message.toLowerCase() : "failed to load polls";
		} finally {
			loadingList = false;
		}
	}

	async function fetchPollStatus(rawMessageId: string) {
		errorMessage = null;
		statusMessage = null;
		formError = null;

		if (!appState.url.trim()) {
			errorMessage = "set a server url in settings first";
			return;
		}

		const parsedId = MessageIdSchema.safeParse(rawMessageId);
		if (!parsedId.success) {
			formError = parsedId.error.issues[0]?.message ?? "invalid message id";
			return;
		}

		messageIdInput = parsedId.data;
		loadingStatus = true;
		try {
			const res = await fetch(buildStatusEndpoint(parsedId.data), {
				method: "GET",
				headers: authHeaders(),
			});
			if (!res.ok) {
				throw new Error(await parseErrorResponse(res));
			}

			const rawJson: unknown = await res.json();
			const parsed = PollStatusResponseSchema.parse(rawJson);
			selectedPoll = parsed;
		} catch (err) {
			errorMessage =
				err instanceof Error ? err.message.toLowerCase() : "failed to load poll status";
		} finally {
			loadingStatus = false;
		}
	}

	function handleStatusSubmit(event: SubmitEvent) {
		event.preventDefault();
		void fetchPollStatus(messageIdInput);
	}

	function handleFilterChange(next: PollFilter) {
		filter = next;
		void fetchPolls(false);
	}

	onMount(() => {
		mounted = true;
		if (appState.url.trim()) {
			void fetchPolls(false);
		}
	});

	$effect(() => {
		const url = appState.url.trim();
		if (!mounted) return;
		if (url) {
			void fetchPolls(false);
		}
	});
</script>

<section class="flex max-w-3xl flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold text-neutral-100">polls</h1>
		</div>

		<button
			type="button"
			onclick={() => fetchPolls(true)}
			disabled={loadingList}
			class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
		>
			{loadingList ? "refreshing..." : "refresh"}
		</button>
	</div>

	<div class="grid gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4 sm:grid-cols-2">
		<div class="flex flex-col gap-1.5">
			<span class="text-xs font-medium text-neutral-300">filter</span>
			<div class="inline-flex rounded border border-neutral-800 bg-neutral-950 p-0.5">
				{#each PollFilterSchema.options as option (option)}
					<button
						type="button"
						onclick={() => handleFilterChange(option)}
						class="flex-1 rounded px-2.5 py-1 text-xs font-medium transition-colors {filter ===
						option
							? 'bg-neutral-800 text-white'
							: 'text-neutral-400 hover:text-neutral-200'}"
					>
						{option}
					</button>
				{/each}
			</div>
		</div>

		<form onsubmit={handleStatusSubmit} class="flex flex-col gap-1.5">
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
					disabled={loadingStatus}
					class="rounded border border-neutral-700 bg-neutral-800 px-2.5 py-1 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
				>
					{loadingStatus ? "..." : "inspect"}
				</button>
			</div>
			{#if formError}
				<p class="text-xs text-red-400" role="alert">{formError}</p>
			{/if}
		</form>
	</div>

	{#if errorMessage}
		<p
			class="rounded border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300"
			role="alert"
		>
			{errorMessage}
		</p>
	{/if}

	{#if statusMessage}
		<p class="text-xs text-emerald-400" role="status">{statusMessage}</p>
	{/if}

	<div class="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-900/40 p-4">
		<div class="flex items-center justify-between">
			<h2 class="text-sm font-semibold text-neutral-200">{filter} polls</h2>
			<span class="text-xs text-neutral-400">{polls.length}</span>
		</div>

		{#if loadingList && polls.length === 0}
			<p class="text-xs text-neutral-400">loading polls...</p>
		{:else if polls.length === 0}
			<p class="text-xs text-neutral-500">no {filter === "all" ? "" : filter} polls found</p>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each polls as poll (poll.message_id)}
					{@const isSelected = selectedPoll?.message_id === poll.message_id}
					<li>
						<button
							type="button"
							onclick={() => fetchPollStatus(poll.message_id)}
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
								<span>id {poll.message_id}</span>
								<span>guild {poll.guild_id}</span>
								<span>ends {formatTime(poll.end_time)}</span>
							</div>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	{#if selectedPoll}
		{@const yesPct = yesPercent(selectedPoll)}
		{@const totalVotes = selectedPoll.yes_votes + selectedPoll.no_votes}
		<div class="flex flex-col gap-4 rounded-lg border border-neutral-700 bg-neutral-900/70 p-4">
			<div class="flex items-start justify-between gap-3">
				<div>
					<div class="flex items-center gap-2">
						<h2 class="text-sm font-semibold text-neutral-100">poll breakdown</h2>
						<span class="text-xs text-neutral-400">#{selectedPoll.message_id}</span>
					</div>
					<p class="mt-1 text-sm font-medium text-neutral-100">
						{selectedPoll.question.toLowerCase()}
					</p>
					{#if selectedPoll.description}
						<p class="mt-0.5 text-xs text-neutral-400">
							{selectedPoll.description.toLowerCase()}
						</p>
					{/if}
				</div>

				<button
					type="button"
					onclick={() => (selectedPoll = null)}
					class="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
				>
					close
				</button>
			</div>

			<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400">
				<span>by {selectedPoll.author_name.toLowerCase()}</span>
				<span>status: {selectedPoll.is_closed ? "closed" : "open"}</span>
				<span>ends {formatTime(selectedPoll.end_time)}</span>
				<span>{totalVotes} {totalVotes === 1 ? "vote" : "votes"}</span>
			</div>

			<div class="flex flex-col gap-1.5">
				<div class="flex justify-between text-xs">
					<span class="text-emerald-400">yes {selectedPoll.yes_votes} ({yesPct}%)</span>
					<span class="text-red-400">no {selectedPoll.no_votes} ({100 - yesPct}%)</span>
				</div>
				<div class="flex h-2 w-full overflow-hidden rounded-full bg-neutral-800">
					{#if totalVotes > 0}
						<div class="bg-emerald-500/80" style="width: {yesPct}%"></div>
						<div class="bg-red-500/80" style="width: {100 - yesPct}%"></div>
					{/if}
				</div>
			</div>

			<div class="grid gap-3 sm:grid-cols-2">
				<div class="rounded border border-neutral-800 bg-neutral-950/70 p-3">
					<h3 class="text-xs font-semibold text-emerald-400">
						yes ({selectedPoll.yes_voters.length})
					</h3>
					{#if selectedPoll.yes_voters.length === 0}
						<p class="mt-1 text-xs text-neutral-500">no votes yet</p>
					{:else}
						<ul class="mt-1.5 space-y-1 text-xs text-neutral-200">
							{#each selectedPoll.yes_voters as voter (voter.user_id)}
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
						no ({selectedPoll.no_voters.length})
					</h3>
					{#if selectedPoll.no_voters.length === 0}
						<p class="mt-1 text-xs text-neutral-500">no votes yet</p>
					{:else}
						<ul class="mt-1.5 space-y-1 text-xs text-neutral-200">
							{#each selectedPoll.no_voters as voter (voter.user_id)}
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
	{/if}
</section>
