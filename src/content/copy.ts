export const copy = {
  brand: "BlaBlaDinner",
  nav: {
    explore: "Explore",
    bookings: "Bookings",
    host: "Host",
    reviews: "Reviews",
    account: "Account",
    login: "Log in",
    signup: "Sign up",
    logout: "Log out",
    becomeHost: "Become a host",
    switchToHosting: "Switch to hosting",
    switchToGuest: "Switch to guest",
  },
  terms: {
    seat: "seat",
    seats: "seats",
    dinner: "dinner",
    menu: "menu",
    course: "course",
    dish: "dish",
    booking: "booking",
    reservation: "reservation",
    priceBreakdown: "Price breakdown",
    pricePerSeat: "Price per seat",
    neighbourhood: "Neighbourhood",
    payAtDinner: "Pay at the dinner",
  },
  actions: {
    reserve: "Reserve",
    requestToBook: "Request to book",
    publishDinner: "Publish dinner",
    cancelBooking: "Cancel booking",
    save: "Save",
    search: "Search",
  },
} as const;

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
