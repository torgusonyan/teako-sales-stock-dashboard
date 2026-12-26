"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createMaterial(formData: FormData) {
  const supabase = createClient();
  const kategori = String(formData.get("kategori") || "").trim();
  const nama_material = String(formData.get("nama_material") || "").trim();
  if (!kategori || !nama_material) {
    return { ok: false, message: "Kategori dan nama bahan wajib diisi." };
  }

  // id_material sengaja tidak dikirim -> digenerate trigger DB (<PREFIX>-NN)
  const payload = {
    kategori,
    nama_material,
    satuan: String(formData.get("satuan") || "").trim() || null,
    harga_satuan: Number(formData.get("harga_satuan") || 0),
    stok_minimum: Number(formData.get("stok_minimum") || 0),
    lokasi_penyimpanan: String(formData.get("lokasi_penyimpanan") || "").trim() || null,
  };

  const { error } = await supabase.from("materials").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/material");
  revalidatePath("/input-stok");
  return { ok: true, message: "Bahan ditambahkan." };
}

export async function updateMaterial(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id_material") || "");
  const nama_material = String(formData.get("nama_material") || "").trim();
  if (!id || !nama_material) return { ok: false, message: "Nama bahan wajib diisi." };

  const patch: Record<string, unknown> = {
    nama_material,
    satuan: String(formData.get("satuan") || "").trim() || null,
    harga_satuan: Number(formData.get("harga_satuan") || 0),
    stok_minimum: Number(formData.get("stok_minimum") || 0),
    lokasi_penyimpanan: String(formData.get("lokasi_penyimpanan") || "").trim() || null,
  };
  // Pindah kategori (opsional). ID bahan TIDAK berubah -> aman utk FIFO/riwayat.
  const kategori = String(formData.get("kategori") || "").trim();
  if (kategori) patch.kategori = kategori;

  const { error } = await supabase
    .from("materials")
    .update(patch)
    .eq("id_material", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/material");
  revalidatePath("/input-stok");
  revalidatePath("/stok");
  return { ok: true, message: "Bahan diperbarui." };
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
