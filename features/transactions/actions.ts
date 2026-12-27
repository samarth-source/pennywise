"use server";

import { revalidatePath } from "next/cache";
import { getOptionalUser } from "@/lib/auth/dal";
import { mapDatabaseError, type ActionResponse } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import {
  createTransactionSchema,
  updateTransactionSchema,
  uuidSchema,
} from "@/lib/validation/finance";

function revalidateTransactionRoutes() {
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/categories");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function createTransactionAction(
  input: unknown,
): Promise<ActionResponse<{ id: string }>> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsed = createTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid transaction data.",
    };
  }

  const supabase = await createClient();

  // Verify category belongs to authenticated user and matches transaction type
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", parsed.data.categoryId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (categoryError) {
    return mapDatabaseError(categoryError, "transaction");
  }
  if (!category) {
    return { ok: false, error: "Selected category was not found." };
  }
  if (category.type !== parsed.data.type) {
    return {
      ok: false,
      error: `Selected category is for ${category.type} entries, not ${parsed.data.type}.`,
    };
  }

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      category_id: parsed.data.categoryId,
      type: parsed.data.type,
      amount_paise: parsed.data.amountPaise,
      occurred_on: parsed.data.occurredOn,
      description: parsed.data.description,
      notes: parsed.data.notes ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return mapDatabaseError(error, "transaction");
  }

  revalidateTransactionRoutes();
  return { ok: true, data: { id: data.id } };
}

export async function updateTransactionAction(
  input: unknown,
): Promise<ActionResponse> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsed = updateTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Invalid transaction update data.",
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
    return mapDatabaseError(categoryError, "transaction");
  }
  if (!category) {
    return { ok: false, error: "Selected category was not found." };
  }
  if (category.type !== parsed.data.type) {
    return {
      ok: false,
      error: `Selected category is for ${category.type} entries, not ${parsed.data.type}.`,
    };
  }

  // Preserve recurring_rule_id and occurrence_key untouched when editing
  const { data: updated, error } = await supabase
    .from("transactions")
    .update({
      category_id: parsed.data.categoryId,
      type: parsed.data.type,
      amount_paise: parsed.data.amountPaise,
      occurred_on: parsed.data.occurredOn,
      description: parsed.data.description,
      notes: parsed.data.notes ?? null,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    return mapDatabaseError(error, "transaction");
  }
  if (!updated || updated.length === 0) {
    return { ok: false, error: "Transaction not found." };
  }

  revalidateTransactionRoutes();
  return { ok: true };
}

export async function deleteTransactionAction(
  transactionId: unknown,
): Promise<ActionResponse> {
  const user = await getOptionalUser();
  if (!user) {
    return { ok: false, error: "Authentication required. Please sign in." };
  }

  const parsedId = uuidSchema.safeParse(transactionId);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid transaction identifier." };
  }

  const supabase = await createClient();
  const { data: deleted, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    return mapDatabaseError(error, "transaction");
  }
  if (!deleted || deleted.length === 0) {
    return { ok: false, error: "Transaction not found." };
  }

  revalidateTransactionRoutes();
  return { ok: true };
}
