"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createOperationalCost(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const category_id = String(formData.get("category_id") || "") || null;
  const nama_biaya = String(formData.get("nama_biaya") || "").trim();
  if (!nama_biaya) return { ok: false, message: "Nama biaya wajib diisi." };

  const { error } = await supabase.from("operational_costs").insert({
    category_id,
    nama_biaya,
    nominal: Number(formData.get("nominal") || 0),
    tipe_pembayaran: String(formData.get("tipe_pembayaran") || "tunai"),
    keterangan: String(formData.get("keterangan") || "").trim() || null,
    catatan: String(formData.get("catatan") || "").trim() || null,
    created_by: user?.id ?? null,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-biaya");
  revalidatePath("/");
  return { ok: true, message: "Biaya tersimpan." };
}
