"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createCategory(formData: FormData) {
  const supabase = createClient();
  const prefix = String(formData.get("prefix") || "").trim().toUpperCase();
  const nama = String(formData.get("nama") || "").trim();
  const domain = String(formData.get("domain") || "");

  if (!/^[A-Z]{2}$/.test(prefix)) {
    return { ok: false, message: "Prefix harus 2 huruf (mis. MB, BP)." };
  }
  if (!nama || (domain !== "produk" && domain !== "bahan")) {
    return { ok: false, message: "Nama & domain wajib diisi." };
  }

  const { error } = await supabase.from("categories").insert({ prefix, nama, domain });
  if (error) {
    const msg = error.message.includes("duplicate")
      ? `Prefix ${prefix} sudah ada untuk domain ${domain}.`
      : error.message;
    return { ok: false, message: msg };
  }

  revalidatePath("/kategori");
  revalidatePath("/produk");
  revalidatePath("/material");
  return { ok: true, message: "Kategori ditambahkan." };
}

export async function deleteCategory(formData: FormData) {
  const supabase = createClient();
  const prefix = String(formData.get("prefix") || "");
  const domain = String(formData.get("domain") || "");
  // kunci komposit: hapus hanya baris prefix+domain yang tepat
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("prefix", prefix)
    .eq("domain", domain);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/kategori");
  return { ok: true, message: "Kategori dihapus." };
}
