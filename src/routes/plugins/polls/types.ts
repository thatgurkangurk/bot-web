import { z } from "zod";

export const PollFilterSchema = z.enum(["active", "closed", "all"]);
export type PollFilter = z.infer<typeof PollFilterSchema>;

export const PollItemSchema = z.object({
	message_id: z.string().min(1),
	channel_id: z.string().min(1),
	guild_id: z.string().min(1),
	author_id: z.string().min(1),
	question: z.string(),
	description: z.string().nullable(),
	is_closed: z.boolean(),
	end_time: z.string(),
});
export type PollItem = z.infer<typeof PollItemSchema>;

export const PollListSchema = z.array(PollItemSchema);

export const PollVoterSchema = z.object({
	user_id: z.string().min(1),
	display_name: z.string(),
});
export type PollVoter = z.infer<typeof PollVoterSchema>;

export const PollStatusSchema = PollItemSchema.extend({
	author_name: z.string(),
	author_avatar: z.string().nullable(),
	yes_votes: z.number().int().nonnegative(),
	no_votes: z.number().int().nonnegative(),
	yes_voters: z.array(PollVoterSchema),
	no_voters: z.array(PollVoterSchema),
});
export type PollStatus = z.infer<typeof PollStatusSchema>;

export const MessageIdSchema = z
	.string()
	.trim()
	.regex(/^-?\d+$/, "message id needs to be a valid integer");
