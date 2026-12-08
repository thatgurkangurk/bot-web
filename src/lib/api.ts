import { z } from "zod";

export function normalizeBaseUrl(rawUrl: string): string {
	return rawUrl.trim().replace(/\/+$/, "");
}

export function buildApiUrl(
	baseUrl: string,
	path: string,
	params?: Record<string, string>
): string {
	const cleanBase = normalizeBaseUrl(baseUrl);
	const cleanPath = path.startsWith("/") ? path : `/${path}`;
	const url = `${cleanBase}${cleanPath}`;

	if (!params) return url;
	const search = new URLSearchParams(params);
	return `${url}?${search.toString()}`;
}

export function authHeaders(token: string, json = false): HeadersInit {
	const headers: Record<string, string> = {};
	const cleanToken = token.trim();
	if (cleanToken) {
		headers.Authorization = `Bearer ${cleanToken}`;
	}
	if (json) {
		headers["Content-Type"] = "application/json";
	}
	return headers;
}

export async function parseErrorResponse(response: Response): Promise<string> {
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

export async function fetchZod<TSchema extends z.ZodTypeAny>(
	url: string,
	schema: TSchema,
	init?: RequestInit
): Promise<z.infer<TSchema>> {
	const res = await fetch(url, init);
	if (!res.ok) {
		throw new Error(await parseErrorResponse(res));
	}
	const raw: unknown = await res.json();
	return schema.parse(raw);
}
