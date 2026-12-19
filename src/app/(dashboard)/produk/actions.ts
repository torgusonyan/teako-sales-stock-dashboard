"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createProduct(formData: FormData) {
  const supabase = createClient();
  const kategori = String(formData.get("kategori") || "").trim();
  const nama_produk = String(formData.get("nama_produk") || "").trim();
  if (!kategori || !nama_produk) {
    return { ok: false, message: "Kategori dan nama produk wajib diisi." };
  }

  // id_product sengaja tidak dikirim -> digenerate trigger DB (<PREFIX>-NN)
  const payload = {
    kategori,
    nama_produk,
    harga_modal: Number(formData.get("harga_modal") || 0),
    harga_jual: Number(formData.get("harga_jual") || 0),
  };

  const { error } = await supabase.from("products").insert(payload);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/produk");
  revalidatePath("/input-penjualan");
  return { ok: true, message: "Produk ditambahkan." };
}

export async function updateProduct(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id_product") || "");
  const nama_produk = String(formData.get("nama_produk") || "").trim();
  if (!id || !nama_produk) return { ok: false, message: "Nama produk wajib diisi." };

  const { error } = await supabase
    .from("products")
    .update({
      nama_produk,
      harga_modal: Number(formData.get("harga_modal") || 0),
      harga_jual: Number(formData.get("harga_jual") || 0),
    })
    .eq("id_product", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/produk");
  revalidatePath("/input-penjualan");
  revalidatePath("/");
  return { ok: true, message: "Produk diperbarui." };
}

export async function deleteProduct(formData: FormData) {
  const supabase = createClient();
  const id = String(formData.get("id_product") || "");

  // hapus penjualan terkait dulu agar tidak melanggar foreign key
  const delSales = await supabase.from("sales").delete().eq("id_product", id);
  if (delSales.error) return { ok: false, message: delSales.error.message };

  const { error } = await supabase.from("products").delete().eq("id_product", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/produk");
  revalidatePath("/input-penjualan");
  revalidatePath("/penjualan");
  revalidatePath("/");
  return { ok: true, message: "Terhapus." };
}
