import { z } from "zod";

export const LAST_GUILD_KEY = "app.birthdays.lastGuildId";

export const BirthdateSchema = z.union([
	z.string().min(1),
	z.object({
		month: z.number().int().min(1).max(12),
		day: z.number().int().min(1).max(31),
	}),
]);

export const UserBirthdayResponseSchema = z.object({
	user_id: z.string().min(1),
	user_name: z.string().min(1),
	avatar_url: z.string().nullable().optional(),
	birthdate: BirthdateSchema.nullable(),
});

export const GuildBirthdaysResponseSchema = z.array(UserBirthdayResponseSchema);

export type RawBirthdate = z.infer<typeof BirthdateSchema>;
export type UserBirthday = z.infer<typeof UserBirthdayResponseSchema>;

export interface ParsedBirthdate {
	month: number;
	day: number;
}

const MONTHS = [
	"january",
	"february",
	"march",
	"april",
	"may",
	"june",
	"july",
	"august",
	"september",
	"october",
	"november",
	"december",
] as const;

export function parseMonthDay(birthdate: RawBirthdate | null): ParsedBirthdate | null {
	if (!birthdate) return null;
	if (typeof birthdate === "object") {
		return { month: birthdate.month, day: birthdate.day };
	}

	const parts = birthdate.split("-").map(Number);
	if (parts.length !== 2 || parts.some(Number.isNaN)) return null;

	const [a, b] = parts;
	// disambiguate if one value > 12; otherwise treat as DD-MM per Birthdate::fmt
	if (a > 12) return { day: a, month: b };
	if (b > 12) return { month: a, day: b };
	return { day: a, month: b };
}

export function formatBirthdate(birthdate: RawBirthdate | null): string {
	const parsed = parseMonthDay(birthdate);
	if (!parsed) return "unknown";
	const monthName = MONTHS[parsed.month - 1] ?? `month ${parsed.month}`;
	return `${monthName} ${parsed.day}`;
}

export function daysUntilBirthday(birthdate: RawBirthdate | null): number | null {
	const parsed = parseMonthDay(birthdate);
	if (!parsed) return null;

	const now = new Date();
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

	for (let offset = 0; offset <= 8; offset++) {
		const year = today.getFullYear() + offset;
		const candidate = new Date(year, parsed.month - 1, parsed.day);
		// skip invalid dates (e.g. Feb 29 on non-leap years)
		if (candidate.getMonth() !== parsed.month - 1 || candidate.getDate() !== parsed.day) {
			continue;
		}
		if (candidate >= today) {
			return Math.round((candidate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
		}
	}

	return null;
}

export function formatCountdown(days: number | null): string {
	if (days === null) return "";
	if (days === 0) return "today";
	if (days === 1) return "tomorrow";
	return `in ${days}d`;
}
