import type { AppError } from "./problem";

export type ErrorAction = { label: string; href?: string; onClick?: "retry" | "refresh" };

export function messageForError(err: AppError, ctx?: { min?: number; max?: number; total?: string }) {
  switch (err.code) {
    case "VALIDATION_FAILED":
      return { message: "Check the highlighted fields and try again.", action: null as ErrorAction | null };
    case "NOT_AUTHENTICATED":
      return { message: "Log in to continue.", action: { label: "Log in", href: "/login" } };
    case "FORBIDDEN":
      return { message: "You don't have access to this page.", action: { label: "Go home", href: "/" } };
    case "EMAIL_ALREADY_REGISTERED":
    case "IAM.DuplicateEmail":
      return { message: "That email already has an account.", action: { label: "Log in", href: "/login" } };
    case "ACCOUNT_LOCKED":
    case "IAM.AccountLocked":
      return { message: "Too many attempts. Try again in 15 minutes.", action: null };
    case "ACCOUNT_SUSPENDED":
    case "IAM.Suspended":
      return { message: "This account is suspended.", action: null };
    case "MENU_NOT_ACTIVATABLE":
      return { message: "Add at least one dish to every course first.", action: null };
    case "DINNER_NOT_PUBLISHABLE":
      return { message: "This dinner is missing details needed before publishing.", action: null };
    case "SOLD_OUT":
      return { message: "This dinner just filled up.", action: { label: "See similar dinners", href: "/search" } };
    case "BOOKING_CLOSED":
    case "DINNER_NOT_AVAILABLE":
      return { message: "Booking for this dinner has closed.", action: null };
    case "SLOTS_OUT_OF_RANGE":
      return { message: `Choose between ${ctx?.min ?? 1} and ${ctx?.max ?? "the available"} seats.`, action: null };
    case "PRICE_CHANGED":
      return { message: `The price changed. New total: ${ctx?.total ?? "updated total"}.`, action: { label: "Review and reserve", onClick: "refresh" } };
    case "ALREADY_BOOKED":
      return { message: "You already have a booking for this dinner.", action: { label: "View booking", href: "/bookings" } };
    case "CANNOT_BOOK_OWN_DINNER":
      return { message: "You can't book your own dinner.", action: null };
    case "REVIEW_WINDOW_CLOSED":
      return { message: "The review period has ended.", action: null };
    case "REVIEW_ALREADY_SUBMITTED":
      return { message: "You've already reviewed this.", action: null };
    case "VERSION_CONFLICT":
      return { message: "This was updated elsewhere. We loaded the latest version.", action: { label: "Reload", onClick: "refresh" } };
    default:
      if ((err.status ?? 500) >= 500) return { message: "Something went wrong on our side. Try again.", action: { label: "Try again", onClick: "retry" } };
      return { message: err.title || "Something went wrong.", action: null };
  }
}
