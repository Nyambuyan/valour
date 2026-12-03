import { z } from "zod";

export const newsletterSignupSchema = z.object({
  // Trim/lowercase before validating so pasted addresses with spaces are accepted.
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  consent: z.literal(true),
  locale: z.enum(["mn", "en"]),
});

export type NewsletterSignupInput = z.infer<typeof newsletterSignupSchema>;
