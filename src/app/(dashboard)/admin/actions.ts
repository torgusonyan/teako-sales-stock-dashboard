"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateRole(formData: FormData): Promise<void> {
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  const role = String(formData.get("role") || "viewer");

  await supabase.from("profiles").update({ role }).eq("id", id);
  revalidatePath("/admin");
}
