import type { Product, RackColor } from '../types/inventory';

export interface ColorCardStyle {
  bg: string;
  border: string;
  headerBg: string;
  titleText: string;
  accentText: string;
  badgeBg: string;
  buttonBg: string;
  swatch: string;
}

export const RACK_CARD_PALETTE: Record<RackColor, ColorCardStyle> = {
  emerald: {
    bg: 'bg-emerald-50/70 dark:bg-emerald-950/35',
    border: 'border-emerald-200 dark:border-emerald-800/70',
    headerBg: 'bg-emerald-100/70 dark:bg-emerald-900/40',
    titleText: 'text-emerald-950 dark:text-emerald-100',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    badgeBg: 'bg-emerald-600 text-white',
    buttonBg: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    swatch: 'bg-emerald-600',
  },
  blue: {
    bg: 'bg-sky-50/70 dark:bg-sky-950/35',
    border: 'border-sky-200 dark:border-sky-800/70',
    headerBg: 'bg-sky-100/70 dark:bg-sky-900/40',
    titleText: 'text-sky-950 dark:text-sky-100',
    accentText: 'text-sky-700 dark:text-sky-300',
    badgeBg: 'bg-sky-600 text-white',
    buttonBg: 'bg-sky-700 hover:bg-sky-800 text-white',
    swatch: 'bg-sky-600',
  },
  amber: {
    bg: 'bg-amber-50/75 dark:bg-amber-950/35',
    border: 'border-amber-200 dark:border-amber-800/70',
    headerBg: 'bg-amber-100/75 dark:bg-amber-900/40',
    titleText: 'text-amber-950 dark:text-amber-100',
    accentText: 'text-amber-800 dark:text-amber-300',
    badgeBg: 'bg-amber-600 text-white',
    buttonBg: 'bg-amber-700 hover:bg-amber-800 text-white',
    swatch: 'bg-amber-600',
  },
  rose: {
    bg: 'bg-rose-50/70 dark:bg-rose-950/35',
    border: 'border-rose-200 dark:border-rose-800/70',
    headerBg: 'bg-rose-100/70 dark:bg-rose-900/40',
    titleText: 'text-rose-950 dark:text-rose-100',
    accentText: 'text-rose-700 dark:text-rose-300',
    badgeBg: 'bg-rose-600 text-white',
    buttonBg: 'bg-rose-700 hover:bg-rose-800 text-white',
    swatch: 'bg-rose-600',
  },
  violet: {
    bg: 'bg-violet-50/70 dark:bg-violet-950/35',
    border: 'border-violet-200 dark:border-violet-800/70',
    headerBg: 'bg-violet-100/70 dark:bg-violet-900/40',
    titleText: 'text-violet-950 dark:text-violet-100',
    accentText: 'text-violet-700 dark:text-violet-300',
    badgeBg: 'bg-violet-600 text-white',
    buttonBg: 'bg-violet-700 hover:bg-violet-800 text-white',
    swatch: 'bg-violet-600',
  },
  teal: {
    bg: 'bg-teal-50/70 dark:bg-teal-950/35',
    border: 'border-teal-200 dark:border-teal-800/70',
    headerBg: 'bg-teal-100/70 dark:bg-teal-900/40',
    titleText: 'text-teal-950 dark:text-teal-100',
    accentText: 'text-teal-700 dark:text-teal-300',
    badgeBg: 'bg-teal-600 text-white',
    buttonBg: 'bg-teal-700 hover:bg-teal-800 text-white',
    swatch: 'bg-teal-600',
  },
  indigo: {
    bg: 'bg-indigo-50/70 dark:bg-indigo-950/35',
    border: 'border-indigo-200 dark:border-indigo-800/70',
    headerBg: 'bg-indigo-100/70 dark:bg-indigo-900/40',
    titleText: 'text-indigo-950 dark:text-indigo-100',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    badgeBg: 'bg-indigo-600 text-white',
    buttonBg: 'bg-indigo-700 hover:bg-indigo-800 text-white',
    swatch: 'bg-indigo-600',
  },
  orange: {
    bg: 'bg-orange-50/70 dark:bg-orange-950/35',
    border: 'border-orange-200 dark:border-orange-800/70',
    headerBg: 'bg-orange-100/70 dark:bg-orange-900/40',
    titleText: 'text-orange-950 dark:text-orange-100',
    accentText: 'text-orange-700 dark:text-orange-300',
    badgeBg: 'bg-orange-600 text-white',
    buttonBg: 'bg-orange-700 hover:bg-orange-800 text-white',
    swatch: 'bg-orange-600',
  },
};

export const RACK_COLORS: RackColor[] = [
  'emerald',
  'amber',
  'blue',
  'violet',
  'teal',
  'rose',
  'indigo',
  'orange',
];

export type StockStatusKey = 'outOfStock' | 'lowStock' | 'expiringSoon' | 'inStock';

export function getProductStockStatus(product: Product): StockStatusKey {
  if (product.stockQuantity <= 0) return 'outOfStock';
  if (product.stockQuantity <= product.lowStockThreshold) return 'lowStock';
  if (product.expiryDate) {
    const diffDays = Math.ceil(
      (new Date(product.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays <= 21) return 'expiringSoon';
  }
  return 'inStock';
}

export function isTodayIso(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string, lang: 'en' | 'bn' | 'ar'): string {
  const locale = lang === 'ar' ? 'ar-EG' : lang === 'bn' ? 'bn-BD' : 'en-GB';
  try {
    return new Date(iso).toLocaleString(locale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}
