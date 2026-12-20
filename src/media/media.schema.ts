import { z } from "zod";
import { MediaStatus, MediaType } from "../../generated/prisma/enums.ts";

export const mediaTypeSchema = z.enum(MediaType);
export const mediaStatusSchema = z.enum(MediaStatus);

const titleSchema = z.string().trim().min(1).max(100);

export const ratingSchema = z.number().int().min(1).max(5);

export const createMediaSchema = z.strictObject({
  title: titleSchema,
  type: mediaTypeSchema,
  status: mediaStatusSchema.default("planned"),
  rating: ratingSchema.optional(),
});

export const updateMediaSchema = z
  .strictObject({
    title: titleSchema.optional(),
    type: mediaTypeSchema.optional(),
    status: mediaStatusSchema.optional(),
    rating: ratingSchema.optional(),
  })
  .refine((changes) => Object.keys(changes).length > 0, {
    error: "At least one field is required",
    // Skip when the body already has other errors, such as unknown fields.
    when: (payload) => payload.issues.length === 0,
  });

export const mediaSortFieldSchema = z.enum(["rating"]);
export const sortOrderSchema = z.enum(["asc", "desc"]);

// One `?type=book` arrives as a string, a repeated `type` as an array.
const typeFilterSchema = z
  .preprocess(
    (value) => (typeof value === "string" ? [value] : value),
    z.array(mediaTypeSchema),
  )
  // Each type once, in the order of the enum.
  .transform((types) =>
    mediaTypeSchema.options.filter((type) => types.includes(type)),
  );

export const listMediaQuerySchema = z
  .object({
    status: mediaStatusSchema.optional(),
    type: typeFilterSchema.optional(),
    sort: mediaSortFieldSchema.optional(),
    order: sortOrderSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine((query) => query.order === undefined || query.sort !== undefined, {
    error: "order requires sort",
    path: ["order"],
    // Skip when the query already has other errors.
    when: (payload) => payload.issues.length === 0,
  });

export const mediaIdParamsSchema = z.object({
  id: z.coerce.number().int().min(1).max(2147483647),
});

export type MediaTypeValue = z.infer<typeof mediaTypeSchema>;
export type MediaStatusValue = z.infer<typeof mediaStatusSchema>;
export type MediaSortField = z.infer<typeof mediaSortFieldSchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type CreateMediaInput = z.infer<typeof createMediaSchema>;
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
export type MediaIdParams = z.infer<typeof mediaIdParamsSchema>;
