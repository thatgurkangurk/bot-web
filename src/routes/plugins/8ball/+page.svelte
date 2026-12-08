<script lang="ts">
	import { onMount } from "svelte";
	import { z } from "zod";
	import { getAppState } from "#lib/state.svelte.js";

	const appState = getAppState();

	const LAST_GUILD_KEY = "app.8ball.lastGuildId";

	const RiggedQueueResponseSchema = z.object({
		guild_id: z.string().min(1),
		answers: z.array(z.string()),
	});

	const ClearRiggedResponseSchema = z.object({
		guild_id: z.string().min(1),
		cleared: z.boolean(),
	});

	const GuildIdSchema = z
		.string()
		.trim()
		.regex(/^\d+$/, "server id needs to be a numeric discord id");

	const RigEightBallInputSchema = z
		.object({
			guildId: GuildIdSchema,
			answer: z.string().trim(),
			extraAnswersText: z.string(),
		})
		.refine(
			(data) => {
				const extra = parseExtraAnswers(data.extraAnswersText);
				return data.answer.length > 0 || extra.length > 0;
			},
			{
				message: "add at least one answer first",
				path: ["answer"],
			}
		);

	type RiggedQueueResponse = z.infer<typeof RiggedQueueResponseSchema>;
	type ClearRiggedResponse = z.infer<typeof ClearRiggedResponseSchema>;

	interface RigEightBallPayload {
		answer?: string;
		answers: string[];
	}

	let guildIdInput = $state("");
	let answerInput = $state("");
	let extraAnswersText = $state("");

	let queue = $state<string[]>([]);
	let activeGuildId = $state<string | null>(null);
	let loadingQueue = $state(false);
	let submitting = $state(false);
	let clearing = $state(false);
	let errorMessage = $state<string | null>(null);
	let statusMessage = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let mounted = $state(false);

	let pendingCount = $derived(
		(answerInput.trim().length > 0 ? 1 : 0) + parseExtraAnswers(extraAnswersText).length
	);

	function parseExtraAnswers(raw: string): string[] {
		return raw
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter((line) => line.length > 0);
	}

	function saveLastGuildId(id: string) {
		if (typeof window === "undefined") return;
		window.localStorage.setItem(LAST_GUILD_KEY, id);
	}

	function buildEndpoint(guildId: string): string {
		const baseUrl = appState.url.trim().replace(/\/+$/, "");
		return `${baseUrl}/plugins/8ball/rig/${encodeURIComponent(guildId)}`;
	}

	function authHeaders(withJson = false): HeadersInit {
		const headers: Record<string, string> = {};
		const token = appState.token.trim();
		if (token) {
			headers.Authorization = `Bearer ${token}`;
		}
		if (withJson) {
			headers["Content-Type"] = "application/json";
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

	async function fetchRiggedQueue(showToast = false) {
		errorMessage = null;
		formError = null;
		if (showToast) statusMessage = null;

		if (!appState.url.trim()) {
			errorMessage = "set a server url in settings first";
			return;
		}

		const parsedGuild = GuildIdSchema.safeParse(guildIdInput);
		if (!parsedGuild.success) {
			formError = parsedGuild.error.issues[0]?.message ?? "invalid server id";
			return;
		}

		loadingQueue = true;
		try {
			const res = await fetch(buildEndpoint(parsedGuild.data), {
				method: "GET",
				headers: authHeaders(false),
			});
			if (!res.ok) {
				throw new Error(await parseErrorResponse(res));
			}

			const rawJson: unknown = await res.json();
			const parsed: RiggedQueueResponse = RiggedQueueResponseSchema.parse(rawJson);
			activeGuildId = parsed.guild_id;
			queue = parsed.answers;
			saveLastGuildId(parsed.guild_id);
			if (showToast) {
				statusMessage = `loaded ${parsed.answers.length} queued`;
			}
		} catch (err) {
			errorMessage = err instanceof Error ? err.message.toLowerCase() : "failed to load queue";
		} finally {
			loadingQueue = false;
		}
	}

	async function handleRigSubmit(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = null;
		statusMessage = null;
		formError = null;

		if (!appState.url.trim()) {
			errorMessage = "set a server url in settings first";
			return;
		}

		const parsedInput = RigEightBallInputSchema.safeParse({
			guildId: guildIdInput,
			answer: answerInput,
			extraAnswersText,
		});

		if (!parsedInput.success) {
			formError = parsedInput.error.issues[0]?.message ?? "invalid input";
			return;
		}

		const { guildId, answer, extraAnswersText: extraRaw } = parsedInput.data;
		const payload: RigEightBallPayload = {
			answers: parseExtraAnswers(extraRaw),
		};
		if (answer.length > 0) {
			payload.answer = answer;
		}

		submitting = true;
		try {
			const res = await fetch(buildEndpoint(guildId), {
				method: "POST",
				headers: authHeaders(true),
				body: JSON.stringify(payload),
			});
			if (!res.ok) {
				throw new Error(await parseErrorResponse(res));
			}

			const rawJson: unknown = await res.json();
			const parsed: RiggedQueueResponse = RiggedQueueResponseSchema.parse(rawJson);
			activeGuildId = parsed.guild_id;
			queue = parsed.answers;
			saveLastGuildId(parsed.guild_id);
			answerInput = "";
			extraAnswersText = "";
			statusMessage = `queued (${parsed.answers.length} total)`;
		} catch (err) {
			errorMessage = err instanceof Error ? err.message.toLowerCase() : "failed to queue answers";
		} finally {
			submitting = false;
		}
	}

	async function handleClearQueue() {
		errorMessage = null;
		statusMessage = null;
		formError = null;

		if (!appState.url.trim()) {
			errorMessage = "set a server url in settings first";
			return;
		}

		const parsedGuild = GuildIdSchema.safeParse(guildIdInput);
		if (!parsedGuild.success) {
			formError = parsedGuild.error.issues[0]?.message ?? "invalid server id";
			return;
		}

		clearing = true;
		try {
			const res = await fetch(buildEndpoint(parsedGuild.data), {
				method: "DELETE",
				headers: authHeaders(false),
			});
			if (!res.ok) {
				throw new Error(await parseErrorResponse(res));
			}

			const rawJson: unknown = await res.json();
			const parsed: ClearRiggedResponse = ClearRiggedResponseSchema.parse(rawJson);
			activeGuildId = parsed.guild_id;
			saveLastGuildId(parsed.guild_id);
			if (parsed.cleared) {
				queue = [];
				statusMessage = "cleared queue";
			} else {
				statusMessage = "queue was already empty";
			}
		} catch (err) {
			errorMessage = err instanceof Error ? err.message.toLowerCase() : "failed to clear queue";
		} finally {
			clearing = false;
		}
	}

	onMount(() => {
		const savedGuild = window.localStorage.getItem(LAST_GUILD_KEY);
		if (savedGuild) {
			guildIdInput = savedGuild;
		}
		mounted = true;

		if (appState.url.trim() && guildIdInput.trim()) {
			void fetchRiggedQueue(false);
		}
	});

	$effect(() => {
		const url = appState.url.trim();
		if (!mounted) return;
		if (url && guildIdInput.trim() && !activeGuildId) {
			void fetchRiggedQueue(false);
		}
	});
</script>

<section class="flex max-w-3xl flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold text-neutral-100">8ball</h1>
		</div>

		<button
			type="button"
			onclick={() => fetchRiggedQueue(true)}
			disabled={loadingQueue || !guildIdInput.trim()}
			class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
		>
			{loadingQueue ? "refreshing..." : "refresh"}
		</button>
	</div>

	<form
		onsubmit={handleRigSubmit}
		class="flex flex-col gap-4 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4"
	>
		<div class="flex flex-col gap-1.5">
			<label for="guild-id" class="text-xs font-medium text-neutral-300">server id</label>
			<div class="flex gap-1.5">
				<input
					id="guild-id"
					type="text"
					inputmode="numeric"
					placeholder="123456789012345678"
					bind:value={guildIdInput}
					required
					class="min-w-0 flex-1 rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
				/>
				<button
					type="button"
					onclick={() => fetchRiggedQueue(true)}
					disabled={loadingQueue}
					class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
				>
					{loadingQueue ? "..." : "load"}
				</button>
			</div>
		</div>

		<div class="flex flex-col gap-1.5">
			<label for="single-answer" class="text-xs font-medium text-neutral-300">
				next answer (optional)
			</label>
			<input
				id="single-answer"
				type="text"
				placeholder="without a doubt"
				bind:value={answerInput}
				class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
			/>
		</div>

		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between">
				<label for="extra-answers" class="text-xs font-medium text-neutral-300">
					more answers (one per line, optional)
				</label>
				{#if pendingCount > 0}
					<span class="text-[11px] text-neutral-400">
						{pendingCount} ready to queue
					</span>
				{/if}
			</div>
			<textarea
				id="extra-answers"
				rows="4"
				placeholder="ask again later&#10;signs point to yes"
				bind:value={extraAnswersText}
				class="rounded border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
			></textarea>
		</div>

		{#if formError}
			<p class="text-xs text-red-400" role="alert">{formError}</p>
		{/if}

		<div class="flex flex-wrap items-center gap-2">
			<button
				type="submit"
				disabled={submitting || pendingCount === 0}
				class="rounded border border-neutral-600 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
			>
				{submitting ? "queueing..." : pendingCount > 0 ? `queue (${pendingCount})` : "queue"}
			</button>
			<button
				type="button"
				onclick={handleClearQueue}
				disabled={clearing}
				class="rounded border border-red-900/70 bg-red-950/50 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-950 disabled:opacity-50"
			>
				{clearing ? "clearing..." : "clear queue"}
			</button>
		</div>
	</form>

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
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<h2 class="text-sm font-semibold text-neutral-200">queued answers</h2>
				<span class="text-xs text-neutral-400">{queue.length}</span>
			</div>
			{#if activeGuildId}
				<span class="text-[11px] text-neutral-400">server {activeGuildId}</span>
			{/if}
		</div>

		{#if loadingQueue && queue.length === 0}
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
	</div>
</section>
