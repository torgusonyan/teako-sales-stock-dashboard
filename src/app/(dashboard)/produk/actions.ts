"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createProduct(formData: FormData): Promise<void> {
  const supabase = createClient();
  const payload = {
    id_product: String(formData.get("id_product") || "").trim(),
    nama_produk: String(formData.get("nama_produk") || "").trim(),
    tipe_produk: String(formData.get("tipe_produk") || "").trim() || null,
    harga_modal: Number(formData.get("harga_modal") || 0),
  };
  if (!payload.id_product || !payload.nama_produk) return;

  await supabase.from("products").insert(payload);
  revalidatePath("/produk");
  revalidatePath("/input-penjualan");
}

export async function deleteProduct(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id_product") || "");
  const { error } = await supabase.from("products").delete().eq("id_product", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/produk");
  revalidatePath("/input-penjualan");
  return { ok: true, message: "Terhapus." };
}
