import { formatInTimeZone } from "date-fns-tz";

export function formatMoneyMinor(amountMinor: number, currency: string, locale = "en-IN") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(amountMinor / 100);
}

export function formatDinnerDateTime(isoUtc: string, timeZone: string) {
  return formatInTimeZone(new Date(isoUtc), timeZone, "EEE d MMM, h:mm a zzz");
}

export function formatDinnerDate(isoUtc: string, timeZone: string) {
  return formatInTimeZone(new Date(isoUtc), timeZone, "EEE d MMM");
}

export function formatReviewDeadline(isoUtc: string) {
  return `Review by ${formatInTimeZone(new Date(isoUtc), "Asia/Kolkata", "d MMM")}`;
}

export function formatReviewDate(isoUtc: string) {
  return formatInTimeZone(new Date(isoUtc), "Asia/Kolkata", "d MMM yyyy");
}

export function formatDistanceKm(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km away`;
}

export function clampSeats(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
