/**
 * An expected business failure, such as insufficient stock. Carries a stable code for the
 * interface. Any other error is treated as a defect.
 */
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export class InsufficientStockError extends DomainError {
  constructor(message = "Not enough stock available") {
    super("INSUFFICIENT_STOCK", message);
  }
}

export class InvalidTransitionError extends DomainError {
  constructor(entity: string, from: string, action: string) {
    super("INVALID_TRANSITION", `Cannot ${action} a ${entity} that is ${from}`);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "You do not have permission to do this") {
    super("FORBIDDEN", message);
  }
}

/** PostgreSQL error codes that are translated into domain errors. */
export const PG = { CHECK_VIOLATION: "23514", UNIQUE_VIOLATION: "23505", FK_VIOLATION: "23503" } as const;

export function pgErrorCode(err: unknown): string | undefined {
  /* Drizzle wraps driver errors; the original is available on `cause`. */
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code ?? e?.cause?.code;
}

export function pgConstraint(err: unknown): string | undefined {
  const e = err as { constraint_name?: string; cause?: { constraint_name?: string } };
  return e?.constraint_name ?? e?.cause?.constraint_name;
}

/** Result type returned by every server action. */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; code?: string };

export async function toActionResult<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof DomainError) return { ok: false, error: err.message, code: err.code };
    console.error(err);
    return { ok: false, error: "Something went wrong. The error has been logged." };
  }
}
