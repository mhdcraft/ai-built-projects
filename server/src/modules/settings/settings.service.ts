import { settingsDto, type SettingsDto, type SettingsUpdateInput } from '@inv/shared';
import { Settings } from './settings.model.js';

const KEY = 'global';

// In-process cache: the app runs as one server process. Cleared on every update.
let cached: SettingsDto | null = null;

function toDto(doc: { lowStockThreshold: number; lowStockAlerts: boolean }): SettingsDto {
  return settingsDto.parse({
    lowStockThreshold: doc.lowStockThreshold,
    lowStockAlerts: doc.lowStockAlerts,
  });
}

/** Current settings, created with defaults on first read. Used by products (03) and movements (04). */
export async function get(): Promise<SettingsDto> {
  if (cached) return cached;
  // Atomic upsert: two first reads at once still end up with one document.
  const doc = await Settings.findOneAndUpdate(
    { key: KEY },
    { $setOnInsert: { key: KEY, lowStockThreshold: 5, lowStockAlerts: true } },
    { upsert: true, new: true },
  );
  cached = toDto(doc);
  return cached;
}

export async function update(actorId: string, input: SettingsUpdateInput): Promise<SettingsDto> {
  await get();
  const doc = await Settings.findOneAndUpdate(
    { key: KEY },
    { $set: { ...input, updatedBy: actorId } },
    { new: true },
  );
  cached = null;
  if (!doc) return get();
  cached = toDto(doc);
  return cached;
}

/** Seeds only: inserts the defaults when missing and never overwrites an existing value. */
export async function ensureDefaults(): Promise<void> {
  await get();
}
