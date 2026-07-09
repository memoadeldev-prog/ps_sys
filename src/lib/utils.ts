import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `${amount.toLocaleString("ar-EG")} ج.م`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} دقيقة`;
  if (m === 0) return `${h} ساعة`;
  return `${h} ساعة ${m} دقيقة`;
}

export function formatTime(date: Date | string): string {
  return new Date(date).toLocaleTimeString("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function getElapsedMinutes(startTime: Date | string): number {
  return Math.floor(
    (Date.now() - new Date(startTime).getTime()) / 1000 / 60
  );
}

export function calculateSessionPrice(
  type: "HOURLY" | "HALF_HOUR" | "OPEN" | "MATCH" | "CAFE",
  pricePerHour: number,
  elapsedMinutes?: number,
  matchPrice?: number,
  matchCount?: number
): number {
  switch (type) {
    case "HOURLY":
      return pricePerHour;
    case "HALF_HOUR":
      return pricePerHour / 2;
    case "OPEN":
      if (!elapsedMinutes) return 0;
      return (elapsedMinutes / 60) * pricePerHour;
    case "MATCH":
      if (!matchPrice || !matchCount) return 0;
      return matchPrice * matchCount;
    case "CAFE":
      return 0;
    default:
      return 0;
  }
}
