export class BookingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingError";
  }
}

export function publicError(error: unknown) {
  if (error instanceof BookingError) return error.message;
  console.error(error);
  return "משהו השתבש. נסו שוב בעוד רגע.";
}
