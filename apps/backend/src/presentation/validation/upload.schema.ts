import { z } from "zod";

export const releaseImageQuerySchema = z.object({
  publicId: z.string().trim().min(1, "publicId is required").max(512),
});
