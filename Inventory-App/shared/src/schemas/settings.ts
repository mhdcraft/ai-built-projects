// Sub-PRD 02: the single Settings document.
import { z } from 'zod';
import { booleanFromInput, numberFromInput } from './common.js';

export const lowStockThreshold = numberFromInput(
  z
    .number({ error: 'آستانه را وارد کنید' })
    .int('آستانه باید عدد صحیح باشد')
    .min(0, 'آستانه نمی‌تواند منفی باشد'),
);

/** GET /settings */
export const settingsDto = z.object({
  lowStockThreshold: z.number().int().min(0),
  lowStockAlerts: z.boolean(),
});
export type SettingsDto = z.infer<typeof settingsDto>;

/** PATCH /settings (Admin). */
export const settingsUpdateSchema = z
  .object({
    lowStockThreshold: lowStockThreshold.optional(),
    lowStockAlerts: booleanFromInput(z.boolean()).optional(),
  })
  .refine((v) => v.lowStockThreshold !== undefined || v.lowStockAlerts !== undefined, {
    message: 'چیزی برای تغییر وجود ندارد',
  });
export type SettingsUpdateInput = z.infer<typeof settingsUpdateSchema>;
