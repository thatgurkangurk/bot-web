<script lang="ts">
	import { resource } from "runed";
	import { z } from "zod";
	import { getAppState } from "#lib/state.svelte.js";
	import { authHeaders, buildApiUrl, fetchZod } from "#lib/api.js";
	import Notice from "#lib/components/notice.svelte";
	import RigForm from "./rig-form.svelte";
	import RigQueue from "./rig-queue.svelte";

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

	interface RigEightBallPayload {
		answer?: string;
		answers: string[];
	}

	function readSavedGuildId(): string {
		if (typeof window === "undefined") return "";
		return window.localStorage.getItem(LAST_GUILD_KEY) ?? "";
	}

	function saveLastGuildId(id: string) {
		if (typeof window === "undefined") return;
		window.localStorage.setItem(LAST_GUILD_KEY, id);
	}

	function parseExtraAnswers(raw: string): string[] {
		return raw
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter((line) => line.length > 0);
	}

	let guildIdInput = $state(readSavedGuildId());
	let answerInput = $state("");
	let extraAnswersText = $state("");

	let submitting = $state(false);
	let clearing = $state(false);
	let statusMessage = $state<string | null>(null);
	let formError = $state<string | null>(null);

	let hasUrl = $derived(Boolean(appState.url.trim()));
	let pendingCount = $derived(
		(answerInput.trim().length > 0 ? 1 : 0) + parseExtraAnswers(extraAnswersText).length
	);

	const queueResource = resource(
		[() => appState.url.trim(), () => guildIdInput.trim()],
		async ([baseUrl, rawGuildId], _, { signal }) => {
			if (!baseUrl) return null;
			const parsed = GuildIdSchema.safeParse(rawGuildId);
			if (!parsed.success) return null;

			const url = buildApiUrl(baseUrl, `/plugins/8ball/rig/${encodeURIComponent(parsed.data)}`);
			const data = await fetchZod(url, RiggedQueueResponseSchema, {
				method: "GET",
				headers: authHeaders(appState.token, false),
				signal,
			});
			saveLastGuildId(data.guild_id);
			return data;
		},
		{ debounce: 250 }
	);

	let queue = $derived(queueResource.current?.answers ?? []);
	let activeGuildId = $derived(queueResource.current?.guild_id ?? null);
	let activeError = $derived(
		!hasUrl
			? "set a server url in settings first"
			: queueResource.error
				? queueResource.error.message.toLowerCase()
				: null
	);

	async function handleLoad() {
		statusMessage = null;
		formError = null;
		if (!hasUrl) return;

		const parsedGuild = GuildIdSchema.safeParse(guildIdInput);
		if (!parsedGuild.success) {
			formError = parsedGuild.error.issues[0]?.message ?? "invalid server id";
			return;
		}

		const data = await queueResource.refetch();
		if (data) {
			statusMessage = `loaded ${data.answers.length} queued`;
		}
	}

	async function handleSubmit() {
		statusMessage = null;
		formError = null;
		if (!hasUrl) return;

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
			const url = buildApiUrl(appState.url, `/plugins/8ball/rig/${encodeURIComponent(guildId)}`);
			const parsed: RiggedQueueResponse = await fetchZod(url, RiggedQueueResponseSchema, {
				method: "POST",
				headers: authHeaders(appState.token, true),
				body: JSON.stringify(payload),
			});
			queueResource.mutate(parsed);
			saveLastGuildId(parsed.guild_id);
			answerInput = "";
			extraAnswersText = "";
			statusMessage = `queued (${parsed.answers.length} total)`;
		} catch (err) {
			formError = err instanceof Error ? err.message.toLowerCase() : "failed to queue answers";
		} finally {
			submitting = false;
		}
	}

	async function handleClear() {
		statusMessage = null;
		formError = null;
		if (!hasUrl) return;

		const parsedGuild = GuildIdSchema.safeParse(guildIdInput);
		if (!parsedGuild.success) {
			formError = parsedGuild.error.issues[0]?.message ?? "invalid server id";
			return;
		}

		clearing = true;
		try {
			const url = buildApiUrl(
				appState.url,
				`/plugins/8ball/rig/${encodeURIComponent(parsedGuild.data)}`
			);
			const parsed = await fetchZod(url, ClearRiggedResponseSchema, {
				method: "DELETE",
				headers: authHeaders(appState.token, false),
			});
			saveLastGuildId(parsed.guild_id);
			if (parsed.cleared) {
				queueResource.mutate({ guild_id: parsed.guild_id, answers: [] });
				statusMessage = "cleared queue";
			} else {
				statusMessage = "queue was already empty";
			}
		} catch (err) {
			formError = err instanceof Error ? err.message.toLowerCase() : "failed to clear queue";
		} finally {
			clearing = false;
		}
	}
</script>

<section class="flex max-w-3xl flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold text-neutral-100">8ball</h1>
		</div>

		<button
			type="button"
			onclick={() => void handleLoad()}
			disabled={queueResource.loading || !guildIdInput.trim() || !hasUrl}
			class="rounded border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
		>
			{queueResource.loading ? "refreshing..." : "refresh"}
		</button>
	</div>

	<RigForm
		bind:guildId={guildIdInput}
		bind:answer={answerInput}
		bind:extraAnswersText
		{pendingCount}
		loadingQueue={queueResource.loading}
		{submitting}
		{clearing}
		disabled={!hasUrl}
		{formError}
		onLoad={() => void handleLoad()}
		onSubmit={() => void handleSubmit()}
		onClear={() => void handleClear()}
	/>

	<Notice variant="error" message={activeError} />
	<Notice variant="status" message={statusMessage} />

	<RigQueue {queue} {activeGuildId} loading={queueResource.loading} />
</section>
