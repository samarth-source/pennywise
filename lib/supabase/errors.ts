import "server-only";

export interface ActionResponse<T = undefined> {
  ok: boolean;
  error?: string;
  code?: string;
  conflictMonths?: string[];
  data?: T;
}

interface PostgresLikeError {
  code?: string;
  message?: string;
  details?: string;
}

/**
 * Translates Postgres / PostgREST errors into safe, user-facing messages
 * without exposing raw table names, SQL statements, or internal details.
 */
export function mapDatabaseError<T = never>(
  error: PostgresLikeError | null | undefined,
  context: "category" | "transaction" | "budget",
): ActionResponse<T> {
  if (!error) {
    return {
      ok: false,
      error: "An unexpected error occurred. Please try again.",
    };
  }

  const code = error.code ?? "";
  const message = error.message ?? "";

  if (message.includes("BUDGET_CONFLICT:")) {
    const rawList = message.split("BUDGET_CONFLICT:")[1] ?? "";
    const monthsText = rawList
      .replace(/^[^0-9]*/, "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    return {
      ok: false,
      code: "BUDGET_CONFLICT",
      conflictMonths: monthsText,
      error:
        monthsText.length > 0
          ? `Conflicting budgets exist for: ${monthsText.join(", ")}. Choose how to resolve them.`
          : "Conflicting budgets exist for the target category. Choose how to resolve them.",
    };
  }

  if (code === "23505") {
    if (context === "category") {
      return {
        ok: false,
        code: "DUPLICATE",
        error: "A category with this name and type already exists.",
      };
    }
    if (context === "budget") {
      return {
        ok: false,
        code: "DUPLICATE",
        error: "A budget already exists for this category and month.",
      };
    }
    return {
      ok: false,
      code: "DUPLICATE",
      error: "A duplicate record already exists.",
    };
  }

  if (code === "23503") {
    return {
      ok: false,
      code: "FOREIGN_KEY",
      error:
        context === "category"
          ? "This category is linked to existing records. Reassign linked items before deleting."
          : "Referenced category or rule was not found or belongs to another account.",
    };
  }

  if (code === "23514") {
    return {
      ok: false,
      code: "CHECK_VIOLATION",
      error: "Submitted values are outside allowed format or safe-amount bounds.",
    };
  }

  if (code === "42501") {
    return {
      ok: false,
      code: "FORBIDDEN",
      error: "You do not have permission to perform this action.",
    };
  }

  if (message.includes("Combined budget limit exceeds")) {
    return {
      ok: false,
      code: "LIMIT_OVERFLOW",
      error: "Combined budget limit exceeds the maximum supported safe amount.",
    };
  }

  return {
    ok: false,
    error: `Unable to save ${context} changes right now. Please try again.`,
  };
}
