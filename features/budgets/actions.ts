"use server";

import { revalidatePath } from "next/cache";
import { getOptionalUser } from "@/lib/auth/dal";
import { mapDatabaseError, type ActionResponse } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { upsertBudgetSchema, uuidSchema } from "@/lib/validation/finance";

function revalidateBudgetRoutes() {
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/categories");
}

export async function upsertBudgetAction(
  input: unknown,
): Promise<ActionResponse<{ id: string }>> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsed = upsertBudgetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid budget data.",
    };
  }

  const supabase = await createClient();

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", parsed.data.categoryId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (categoryError) {
    return mapDatabaseError(categoryError, "budget");
  }
  if (!category) {
    return { ok: false, error: "Selected category was not found." };
  }
  if (category.type !== "expense") {
    return {
      ok: false,
      error: "Monthly budgets can only be configured for expense categories.",
    };
  }

  const { data, error } = await supabase
    .from("budgets")
    .upsert(
      {
        user_id: user.id,
        category_id: parsed.data.categoryId,
        month: parsed.data.month,
        limit_paise: parsed.data.limitPaise,
      },
      { onConflict: "user_id,category_id,month" },
    )
    .select("id")
    .single();

  if (error || !data) {
    return mapDatabaseError(error, "budget");
  }

  revalidateBudgetRoutes();
  return { ok: true, data: { id: data.id } };
}

export async function deleteBudgetAction(
  budgetId: unknown,
): Promise<ActionResponse> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsedId = uuidSchema.safeParse(budgetId);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid budget identifier." };
  }

  const supabase = await createClient();
  const { data: deleted, error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    return mapDatabaseError(error, "budget");
  }
  if (!deleted || deleted.length === 0) {
    return { ok: false, error: "Budget not found." };
  }

  revalidateBudgetRoutes();
  return { ok: true };
}
