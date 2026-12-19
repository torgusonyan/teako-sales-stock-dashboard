"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createMaterial(formData: FormData): Promise<void> {
  const supabase = createClient();
  const payload = {
    id_material: String(formData.get("id_material") || "").trim(),
    nama_material: String(formData.get("nama_material") || "").trim(),
    tipe_material: String(formData.get("tipe_material") || "").trim() || null,
    satuan: String(formData.get("satuan") || "").trim() || null,
    harga_satuan: Number(formData.get("harga_satuan") || 0),
    stok_minimum: Number(formData.get("stok_minimum") || 0),
    lokasi_penyimpanan: String(formData.get("lokasi_penyimpanan") || "").trim() || null,
  };
  if (!payload.id_material || !payload.nama_material) return;

  await supabase.from("materials").insert(payload);
  revalidatePath("/material");
  revalidatePath("/input-stok");
}

export async function deleteMaterial(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id_material") || "");

  // hapus mutasi stok terkait dulu agar tidak melanggar foreign key
  const delMoves = await supabase.from("stock_movements").delete().eq("id_material", id);
  if (delMoves.error) return { ok: false, message: delMoves.error.message };

  const { error } = await supabase.from("materials").delete().eq("id_material", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/material");
  revalidatePath("/input-stok");
  revalidatePath("/stok");
  revalidatePath("/");
  return { ok: true, message: "Terhapus." };
}
