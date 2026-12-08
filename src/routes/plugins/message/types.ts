import { z } from "zod";

const SnowflakeSchema = z.string().trim().regex(/^\d+$/, "needs to be a numeric discord snowflake");

export const MessageInputSchema = z.object({
	channelId: SnowflakeSchema,
	message: z.string().trim().min(1, "message cannot be empty"),
	replyToId: z
		.string()
		.trim()
		.refine((val) => val.length === 0 || /^\d+$/.test(val), {
			message: "reply_to_id needs to be a numeric discord snowflake",
		}),
});

export const MessageResponseSchema = z.object({
	success: z.boolean(),
	message: z.string(),
});

export type MessageInput = z.infer<typeof MessageInputSchema>;
export type MessageResponse = z.infer<typeof MessageResponseSchema>;

export interface MessagePayload {
	channel_id: string;
	message: string;
	reply_to_id?: string;
}

export interface SentMessageLog {
	id: string;
	channel_id: string;
	message: string;
	reply_to_id: string | null;
	sent_at: string;
}
