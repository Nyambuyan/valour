import { z } from "zod";

export const newsletterSignupSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
  consent: z.literal(true),
  locale: z.enum(["mn", "en"]),
});

export type NewsletterSignupInput = z.infer<typeof newsletterSignupSchema>;
