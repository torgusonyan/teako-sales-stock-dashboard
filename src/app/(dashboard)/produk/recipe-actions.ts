"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addRecipeLine(formData: FormData) {
  const supabase = createClient();
  const id_product = String(formData.get("id_product") || "");
  const id_material = String(formData.get("id_material") || "");
  const qty_used = Number(formData.get("qty_used") || 0);
  if (!id_product || !id_material || qty_used <= 0) {
    return { ok: false, message: "Pilih bahan dan isi qty > 0." };
  }
  // upsert agar edit qty untuk bahan yang sama tidak bentrok unique
  const { error } = await supabase
    .from("product_recipes")
    .upsert({ id_product, id_material, qty_used }, { onConflict: "id_product,id_material" });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/produk");
  return { ok: true, message: "Bahan resep ditambahkan." };
}

export async function removeRecipeLine(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  const { error } = await supabase.from("product_recipes").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/produk");
  return { ok: true, message: "Dihapus." };
}
