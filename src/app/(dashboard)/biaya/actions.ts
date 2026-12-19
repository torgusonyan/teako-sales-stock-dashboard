"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createCostCategory(formData: FormData) {
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  const tipe = String(formData.get("tipe") || "bulanan");
  if (!nama) return { ok: false, message: "Nama biaya wajib diisi." };

  const { error } = await supabase.from("cost_categories").insert({
    nama,
    tipe,
    default_nominal: Number(formData.get("default_nominal") || 0),
    catatan: String(formData.get("catatan") || "").trim() || null,
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/biaya");
  revalidatePath("/input-biaya");
  return { ok: true, message: "Kategori biaya ditambahkan." };
}

export async function toggleCostCategory(formData: FormData): Promise<void> {
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  const aktif = String(formData.get("aktif") || "") === "true";
  await supabase.from("cost_categories").update({ aktif: !aktif }).eq("id", id);
  revalidatePath("/biaya");
  revalidatePath("/input-biaya");
}

export async function deleteCostCategory(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  const { error } = await supabase.from("cost_categories").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/biaya");
  revalidatePath("/input-biaya");
  return { ok: true, message: "Terhapus." };
}
