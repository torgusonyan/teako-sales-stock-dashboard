"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createSale(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const payload = {
    id_product: String(formData.get("id_product") || ""),
    // nomor_penjualan diisi otomatis oleh trigger database (INV-YYYYMMDD-0001)
    quantity: Number(formData.get("quantity") || 0),
    discount: Number(formData.get("discount") || 0),
    harga_satuan: Number(formData.get("harga_satuan") || 0),
    tanggal_beli: String(formData.get("tanggal_beli") || ""),
    tipe_pembayaran: String(formData.get("tipe_pembayaran") || "tunai"),
    bank_tujuan: String(formData.get("bank_tujuan") || ""),
    created_by: user?.id ?? null,
  };

  const { error } = await supabase.from("sales").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-penjualan");
  revalidatePath("/penjualan");
  revalidatePath("/");
  return { ok: true, message: "Penjualan tersimpan." };
}
