"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createSale(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // cek peran untuk menentukan apakah boleh set tanggal manual
  let role = "viewer";
  if (user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    role = data?.role ?? "viewer";
  }

  const payload: Record<string, unknown> = {
    id_product: String(formData.get("id_product") || ""),
    quantity: Number(formData.get("quantity") || 0),
    discount: Number(formData.get("discount") || 0),
    harga_satuan: Number(formData.get("harga_satuan") || 0),
    tipe_pembayaran: String(formData.get("tipe_pembayaran") || "tunai"),
    remarks: String(formData.get("remarks") || "").trim() || null,
    created_by: user?.id ?? null,
    // tanggal_beli TIDAK dikirim untuk kasir -> DB pakai default now() (sampai detik)
  };

  // hanya admin yang boleh menetapkan/menimpa tanggal (anti-manipulasi kasir)
  const manualDate = String(formData.get("tanggal_beli") || "").trim();
  if (role === "admin" && manualDate) {
    payload.tanggal_beli = new Date(manualDate).toISOString();
  }

  const { error } = await supabase.from("sales").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-penjualan");
  revalidatePath("/penjualan");
  revalidatePath("/");
  return { ok: true, message: "Penjualan tersimpan." };
}
