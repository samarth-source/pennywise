"use server";

import { revalidatePath } from "next/cache";
import { getOptionalUser } from "@/lib/auth/dal";
import { mapDatabaseError, type ActionResponse } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import {
  categoryInputSchema,
  reassignAndDeleteCategorySchema,
  updateCategorySchema,
  uuidSchema,
} from "@/lib/validation/finance";

function revalidateCategoryRoutes() {
  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function createCategoryAction(
  input: unknown,
): Promise<ActionResponse<{ id: string }>> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category data.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      type: parsed.data.type,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
    .select("id")
    .single();

  if (error || !data) {
    return mapDatabaseError(error, "category");
  }

  revalidateCategoryRoutes();
  return { ok: true, data: { id: data.id } };
}

export async function updateCategoryAction(
  input: unknown,
): Promise<ActionResponse> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category update data.",
    };
  }

  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return mapDatabaseError(fetchError, "category");
  }
  if (!existing) {
    return { ok: false, error: "Category not found." };
  }
  if (existing.type !== parsed.data.type) {
    return {
      ok: false,
      error: "Category type cannot be changed after creation.",
    };
  }

  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id);

  if (error) {
    return mapDatabaseError(error, "category");
  }

  revalidateCategoryRoutes();
  return { ok: true };
}

export async function deleteCategoryAction(
  categoryId: unknown,
): Promise<ActionResponse> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsedId = uuidSchema.safeParse(categoryId);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid category identifier." };
  }

  const supabase = await createClient();

  const [txRes, budgetRes, ruleRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("category_id", parsedId.data)
      .eq("user_id", user.id),
    supabase
      .from("budgets")
      .select("id", { count: "exact", head: true })
      .eq("category_id", parsedId.data)
      .eq("user_id", user.id),
    supabase
      .from("recurring_rules")
      .select("id", { count: "exact", head: true })
      .eq("category_id", parsedId.data)
      .eq("user_id", user.id),
  ]);

  if (txRes.error || budgetRes.error || ruleRes.error) {
    return mapDatabaseError(
      txRes.error ?? budgetRes.error ?? ruleRes.error,
      "category",
    );
  }

  const txCount = txRes.count ?? 0;
  const budgetCount = budgetRes.count ?? 0;
  const ruleCount = ruleRes.count ?? 0;

  if (txCount > 0 || budgetCount > 0 || ruleCount > 0) {
    return {
      ok: false,
      code: "CATEGORY_IN_USE",
      error: `This category is referenced by ${txCount} transaction(s), ${budgetCount} budget(s), and ${ruleCount} recurring rule(s). Reassign linked items before deleting.`,
    };
  }

  const { data: deleted, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    return mapDatabaseError(error, "category");
  }
  if (!deleted || deleted.length === 0) {
    return { ok: false, error: "Category not found." };
  }

  revalidateCategoryRoutes();
  return { ok: true };
}

export async function reassignAndDeleteCategoryAction(
  input: unknown,
): Promise<ActionResponse> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsed = reassignAndDeleteCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Invalid reassignment request.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("reassign_and_delete_category", {
    p_source_id: parsed.data.sourceId,
    p_target_id: parsed.data.targetId,
    p_budget_conflict: parsed.data.budgetConflict,
  });

  if (error) {
    return mapDatabaseError(error, "category");
  }

  revalidateCategoryRoutes();
  return { ok: true };
}
