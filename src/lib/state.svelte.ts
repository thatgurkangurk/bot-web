import { createContext } from "svelte";

const STORAGE_KEYS = {
	url: "app.url",
	token: "app.token",
} as const;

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
}

const [getAppState, setAppState] = createContext<AppState>();

function initialiseState() {
	setAppState(new AppState());
}

export { getAppState, initialiseState };
