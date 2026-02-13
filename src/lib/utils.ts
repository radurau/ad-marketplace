import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount);
}

export function formatPercentage(value: number): string {
  if (value < 0.01 && value > 0) return '<0.01%';
  return `${value.toFixed(2)}%`;
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function calculatePercentage(userPaid: number, totalPaid: number): number {
  if (totalPaid === 0) return 0;
  return (userPaid / totalPaid) * 100;
}

export function getAdDimensions(percentage: number): { cols: number; rows: number } {
  // Map percentage to grid spans for a responsive layout
  if (percentage >= 25) return { cols: 4, rows: 3 };
  if (percentage >= 15) return { cols: 3, rows: 3 };
  if (percentage >= 10) return { cols: 3, rows: 2 };
  if (percentage >= 5) return { cols: 2, rows: 2 };
  if (percentage >= 2) return { cols: 2, rows: 1 };
  if (percentage >= 0.5) return { cols: 1, rows: 1 };
  return { cols: 1, rows: 1 };
}

export const MAX_TOTAL_ADS = parseInt(process.env.MAX_TOTAL_ADS || '1000000', 10);
