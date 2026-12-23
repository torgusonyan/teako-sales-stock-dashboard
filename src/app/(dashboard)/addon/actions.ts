"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createAddon(formData: FormData) {
  const supabase = createClient();
  const nama = String(formData.get("nama") || "").trim();
  const id_material = String(formData.get("id_material") || "");
  const harga_jual = Number(formData.get("harga_jual") || 0);
  const qty_used = Number(formData.get("qty_used") || 1);

  if (!nama) return { ok: false, message: "Nama add-on wajib diisi." };
  if (!id_material) return { ok: false, message: "Bahan terkait wajib dipilih." };
  if (!(qty_used > 0)) return { ok: false, message: "Qty bahan harus > 0." };

  const { error } = await supabase
    .from("addons")
    .insert({ nama, id_material, harga_jual, qty_used });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/addon");
  revalidatePath("/input-penjualan");
  return { ok: true, message: "Add-on ditambahkan." };
}

export async function updateAddon(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  const nama = String(formData.get("nama") || "").trim();
  const harga_jual = Number(formData.get("harga_jual") || 0);
  const qty_used = Number(formData.get("qty_used") || 1);
  const aktif = String(formData.get("aktif") || "true") === "true";

  if (!nama) return { ok: false, message: "Nama add-on wajib diisi." };

  const { error } = await supabase
    .from("addons")
    .update({ nama, harga_jual, qty_used, aktif })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/addon");
  revalidatePath("/input-penjualan");
  return { ok: true, message: "Add-on diperbarui." };
}

export async function deleteAddon(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  const { error } = await supabase.from("addons").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/addon");
  revalidatePath("/input-penjualan");
  return { ok: true, message: "Add-on dihapus." };
}
