import { createContext } from "svelte";
import { resource } from "runed";
import { z } from "zod";
import { authHeaders, buildApiUrl, fetchZod } from "#lib/api.js";

const STORAGE_KEYS = {
	url: "app.url",
	token: "app.token",
} as const;

export const GuildItemSchema = z.object({
	id: z.string().min(1),
	name: z.string(),
	owner: z.boolean(),
});
export type GuildItem = z.infer<typeof GuildItemSchema>;

export const GuildsResponseSchema = z.object({
	total: z.number().int().nonnegative(),
	guilds: z.array(GuildItemSchema),
});
export type GuildsResponse = z.infer<typeof GuildsResponseSchema>;

function readStorage(key: string): string {
	if (typeof window === "undefined") return "";
	return window.localStorage.getItem(key) ?? "";
}

function writeStorage(key: string, value: string): void {
	if (typeof window === "undefined") return;
	if (value) {
		window.localStorage.setItem(key, value);
	} else {
		window.localStorage.removeItem(key);
	}
}

class AppState {
	#url = $state<string>(readStorage(STORAGE_KEYS.url));
	#token = $state<string>(readStorage(STORAGE_KEYS.token));

	#guildsResource = resource(
		[() => this.#url.trim(), () => this.#token.trim()],
		async ([cleanUrl, cleanToken], _, { signal }) => {
			if (!cleanUrl) return [] as GuildItem[];

			const endpoint = buildApiUrl(cleanUrl, "/api/guilds");
			const data = await fetchZod(endpoint, GuildsResponseSchema, {
				method: "GET",
				headers: authHeaders(cleanToken, false),
				signal,
			});
			return data.guilds;
		}
	);

	get url(): string {
		return this.#url;
	}

	set url(value: string) {
		this.#url = value;
		writeStorage(STORAGE_KEYS.url, value);
	}

	get token(): string {
		return this.#token;
	}

	set token(value: string) {
		this.#token = value;
		writeStorage(STORAGE_KEYS.token, value);
	}

	get guilds(): GuildItem[] {
		return this.#guildsResource.current ?? [];
	}

	get guildsLoading(): boolean {
		return this.#guildsResource.loading;
	}

	get guildsError(): string | null {
		if (!this.#url.trim()) return null;
		return this.#guildsResource.error ? this.#guildsResource.error.message.toLowerCase() : null;
	}

	refreshGuilds() {
		return this.#guildsResource.refetch();
	}
}

const [getAppState, setAppState] = createContext<AppState>();

function initialiseState(): AppState {
	const state = new AppState();
	setAppState(state);
	return state;
}

export { getAppState, initialiseState, AppState };
