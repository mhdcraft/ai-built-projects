// Every enum the API uses. Values are the exact strings stored in MongoDB and sent over the wire.

export const ROLES = ['admin', 'staff'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['pending', 'active', 'rejected'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const UNITS = ['pcs', 'kg', 'box'] as const;
export type Unit = (typeof UNITS)[number];

/** Units whose quantities must be whole numbers. kg allows up to 2 decimals. */
export const WHOLE_NUMBER_UNITS: readonly Unit[] = ['pcs', 'box'];

/** Persian labels for units, used by the UI and bot messages. */
export const UNIT_LABELS_FA: Record<Unit, string> = {
  pcs: 'عدد',
  kg: 'کیلوگرم',
  box: 'جعبه',
};

export const MOVEMENT_TYPES = ['initial', 'receive', 'ship', 'adjustment'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const STOCK_STATUSES = ['in_stock', 'low_stock', 'out_of_stock'] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export const OTP_PURPOSES = ['login', 'signup', 'link'] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

export const OTP_STATUSES = ['waiting', 'code_sent', 'expired', 'locked'] as const;
export type OtpStatus = (typeof OTP_STATUSES)[number];

export const USER_ACTIONS = ['approve', 'reject', 'block', 'reactivate'] as const;
export type UserAction = (typeof USER_ACTIONS)[number];

/** Allowed page sizes for every paginated list. */
export const PAGE_SIZES = [10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

export const DASHBOARD_RANGES = [7, 30, 90] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const CHART_METRICS = ['units', 'value'] as const;
export type ChartMetric = (typeof CHART_METRICS)[number];

export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

/** Time zone used to group dashboard days. */
export const BUSINESS_TIME_ZONE = 'Asia/Tehran';

/**
 * Stock status is computed, never stored (sub-PRD 00).
 * Kept here so server filters and client badges agree on the boundaries.
 */
export function stockStatusOf(quantity: number, threshold: number): StockStatus {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= threshold) return 'low_stock';
  return 'in_stock';
}
