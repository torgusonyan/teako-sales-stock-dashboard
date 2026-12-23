"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function roleOf(supabase: ReturnType<typeof createClient>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { role: "viewer", uid: null as string | null };
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return { role: data?.role ?? "viewer", uid: user.id };
}

export async function updateSale(formData: FormData) {
  const supabase = createClient();
  const { role } = await roleOf(supabase);
  if (role !== "editor" && role !== "admin") {
    return { ok: false, message: "Hanya editor/admin yang boleh mengubah penjualan." };
  }

  const id = String(formData.get("id") || "");
  if (!id) return { ok: false, message: "ID penjualan tidak valid." };

  const patch: Record<string, unknown> = {
    id_product: String(formData.get("id_product") || ""),
    quantity: Number(formData.get("quantity") || 0),
    harga_satuan: Number(formData.get("harga_satuan") || 0),
    discount: Number(formData.get("discount") || 0),
    tipe_pembayaran: String(formData.get("tipe_pembayaran") || "tunai"),
    remarks: String(formData.get("remarks") || "").trim() || null,
  };

  // tanggal hanya admin
  const manualDate = String(formData.get("tanggal_beli") || "").trim();
  if (role === "admin" && manualDate) {
    patch.tanggal_beli = new Date(manualDate).toISOString();
  }

  const { error } = await supabase.from("sales").update(patch).eq("id", id);
  if (error) {
    // guard DB: penjualan dgn add-on tak boleh ubah qty/produk
    return { ok: false, message: error.message };
  }

  revalidatePath("/log-penjualan");
  revalidatePath("/penjualan");
  revalidatePath("/");
  return { ok: true, message: "Penjualan diperbarui." };
}

export async function deleteSale(formData: FormData) {
  const supabase = createClient();
  const { role } = await roleOf(supabase);
  if (role !== "editor" && role !== "admin") {
    return { ok: false, message: "Hanya editor/admin yang boleh menghapus penjualan." };
  }
  const id = String(formData.get("id") || "");
  if (!id) return { ok: false, message: "ID penjualan tidak valid." };

  const { error } = await supabase.from("sales").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-penjualan");
  revalidatePath("/penjualan");
  revalidatePath("/");
  return { ok: true, message: "Penjualan dihapus & stok dikembalikan." };
}
