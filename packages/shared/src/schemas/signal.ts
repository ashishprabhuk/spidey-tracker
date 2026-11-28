import { z } from 'zod';
import { getReportCategory, REPORT_CATEGORIES } from '../types/signal.js';

const CATEGORY_IDS = REPORT_CATEGORIES.map((c) => c.id) as [string, ...string[]];

export const ReportCategorySchema = z.enum(CATEGORY_IDS);

export const ReportSeveritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export const ReportStatusSchema = z.enum(['ACTIVE', 'ENDED', 'EXPIRED']);

export const ReportVoteSchema = z.enum(['CONFIRM', 'FLAG']);

/**
 * Validates a new report. Duration and free-text rules come from the category
 * config, so adding a category does not require touching this schema.
 */
export const ReportCreateSchema = z
  .object({
    category: ReportCategorySchema,
    description: z
      .string()
      .max(280, 'Details cannot exceed 280 characters')
      .optional(),
    severity: ReportSeveritySchema,
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    durationMinutes: z.number().int().positive(),
  })
  .superRefine((input, ctx) => {
    const category = getReportCategory(input.category);

    if (!category.allowedDurations.includes(input.durationMinutes)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['durationMinutes'],
        message: `${category.label} reports cannot stay active that long`,
      });
    }

    if (!category.allowsDescription && input.description?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['description'],
        message: `${category.label} reports cannot include free-text details`,
      });
    }
  });

export const ReportQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusMeters: z.coerce.number().positive().default(10000),
  category: z.string().optional(),
  searchQuery: z.string().optional(),
});

export const BoundingBoxSchema = z
  .object({
    minLat: z.number().min(-90).max(90),
    minLng: z.number().min(-180).max(180),
    maxLat: z.number().min(-90).max(90),
    maxLng: z.number().min(-180).max(180),
  })
  .refine((b) => b.minLat <= b.maxLat, {
    message: 'minLat must not exceed maxLat',
    path: ['minLat'],
  })
  .refine((b) => b.minLng <= b.maxLng, {
    message: 'minLng must not exceed maxLng',
    path: ['minLng'],
  });
