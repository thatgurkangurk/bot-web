import { resource } from "runed";
import { getAppState } from "#lib/state.svelte.js";
import { authHeaders, buildApiUrl, fetchZod } from "#lib/api.js";
import { GuildBirthdaysResponseSchema, LAST_GUILD_KEY, type UserBirthday } from "./types.js";

function readSavedGuildId(): string {
	if (typeof window === "undefined") return "";
	return window.localStorage.getItem(LAST_GUILD_KEY) ?? "";
}

function saveLastGuildId(id: string) {
	if (typeof window === "undefined") return;
	window.localStorage.setItem(LAST_GUILD_KEY, id);
}

export class BirthdaysState {
	readonly app = getAppState();

	selectedGuildId = $state(readSavedGuildId());
	statusMessage = $state<string | null>(null);

	readonly resource = resource(
		[() => this.app.url.trim(), () => this.selectedGuildId],
		async ([baseUrl, guildId], _, { signal }) => {
			if (!baseUrl || !guildId) return null;

			const url = buildApiUrl(baseUrl, `/plugins/birthdays/guilds/${encodeURIComponent(guildId)}`);
			const data = await fetchZod(url, GuildBirthdaysResponseSchema, {
				method: "GET",
				headers: authHeaders(this.app.token, false),
				signal,
			});
			saveLastGuildId(guildId);
			return data;
		}
	);

	readonly hasUrl = $derived(Boolean(this.app.url.trim()));
	readonly birthdays = $derived<UserBirthday[]>(this.resource.current ?? []);
	readonly loading = $derived(this.resource.loading);

	readonly selectedGuild = $derived(
		this.app.guilds.find((g) => g.id === this.selectedGuildId) ?? null
	);

	readonly listLabel = $derived(
		this.selectedGuild
			? `${this.birthdays.length} · ${this.selectedGuild.name.toLowerCase()}`
			: this.selectedGuildId
				? `${this.birthdays.length} · server ${this.selectedGuildId}`
				: `${this.birthdays.length}`
	);

	readonly activeError = $derived(
		!this.hasUrl
			? "set a server url in settings first"
			: this.app.guildsError
				? this.app.guildsError
				: this.resource.error
					? this.resource.error.message.toLowerCase()
					: null
	);

	constructor() {
		$effect(() => {
			if (this.app.guilds.length === 0) return;
			const exists = this.app.guilds.some((g) => g.id === this.selectedGuildId);
			if (!exists) {
				this.selectedGuildId = this.app.guilds[0].id;
			}
		});
	}

	async refresh() {
		this.statusMessage = null;
		if (!this.hasUrl || !this.selectedGuildId) return;

		const data = await this.resource.refetch();
		if (data) {
			this.statusMessage = `loaded ${data.length} ${data.length === 1 ? "birthday" : "birthdays"}`;
		}
	}

	async reloadGuilds() {
		this.statusMessage = null;
		await this.app.refreshGuilds();
	}
}
