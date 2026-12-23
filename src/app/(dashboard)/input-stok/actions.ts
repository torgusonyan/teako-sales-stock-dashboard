"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createMovement(formData: FormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Halaman ini KHUSUS stok masuk. quantity_keluar dikunci 0.
  // Pengurangan stok terjadi otomatis via BOM (penjualan); keluar manual
  // (spoilage/opname) ditangani lewat tipe mutasi lain di masa depan.
  const payload = {
    id_material: String(formData.get("id_material") || ""),
    quantity_masuk: Number(formData.get("quantity_masuk") || 0),
    quantity_keluar: 0,
    unit_cost: numOrNull(formData.get("unit_cost")),
    tipe_mutasi: "in",
    keperluan: String(formData.get("keperluan") || ""),
    tanggal_pembelian: emptyToNull(formData.get("tanggal_pembelian")),
    tanggal_pengiriman: emptyToNull(formData.get("tanggal_pengiriman")),
    tanggal_tiba: emptyToNull(formData.get("tanggal_tiba")),
    catatan: String(formData.get("catatan") || ""),
    created_by: user?.id ?? null,
  };

  const { error } = await supabase.from("stock_movements").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-stok");
  revalidatePath("/stok");
  revalidatePath("/");
  return { ok: true, message: "Mutasi stok tersimpan." };
}

function emptyToNull(v: FormDataEntryValue | null): string | null {
  const s = String(v || "");
  return s === "" ? null : s;
}

// 0 / kosong -> null, supaya batch pakai fallback harga_satuan bahan.
function numOrNull(v: FormDataEntryValue | null): number | null {
  const n = Number(v || 0);
  return n > 0 ? n : null;
}
