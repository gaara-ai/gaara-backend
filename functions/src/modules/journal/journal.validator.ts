import { z } from "zod";

export const createJournalSchema = z.object({
  text: z
    .string()
    .min(10, "Journal text must be at least 10 characters")
    .max(10_000, "Journal text cannot exceed 10,000 characters")
    .trim(),
  title: z.string().min(1).max(200).trim().optional(),
  tags: z.array(z.string().max(50).trim()).max(20).optional(),
});

export const listJournalSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
  tag: z.string().optional(),
});

export type CreateJournalInput = z.infer<typeof createJournalSchema>;
export type ListJournalInput = z.infer<typeof listJournalSchema>;

export function validateCreateJournal(data: unknown): CreateJournalInput {
  return createJournalSchema.parse(data);
}

export function validateListJournal(data: unknown): ListJournalInput {
  return listJournalSchema.parse(data);
}
