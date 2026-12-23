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

  const { data: inserted, error } = await supabase
    .from("sales")
    .insert(payload)
    .select("id")
    .single();
  if (error) return { ok: false, message: error.message };

  // Add-on (opsional): dikirim sebagai JSON [{id_material, qty, unit_price}]
  // Dibuat SETELAH sale ada (butuh sale_id). Trigger DB mengurus stok/FIFO/HPP.
  const addonsRaw = String(formData.get("addons") || "").trim();
  if (addonsRaw && inserted?.id) {
    try {
      const addons = JSON.parse(addonsRaw) as {
        addon_id: string;
        addon_qty: number;
        unit_price: number;
      }[];
      const rows = addons
        .filter((a) => a.addon_id && Number(a.addon_qty) > 0)
        .map((a) => ({
          sale_id: inserted.id,
          addon_id: a.addon_id,
          addon_qty: Number(a.addon_qty),
          unit_price: Number(a.unit_price || 0),
          // id_material & qty diisi otomatis oleh trigger on_addon_insert dari master
        }));
      if (rows.length > 0) {
        const { error: aerr } = await supabase.from("sale_addons").insert(rows);
        if (aerr) {
          return {
            ok: false,
            message: "Penjualan tersimpan, tapi add-on gagal: " + aerr.message,
          };
        }
      }
    } catch {
      return { ok: false, message: "Format add-on tidak valid." };
    }
  }

  revalidatePath("/log-penjualan");
  revalidatePath("/penjualan");
  revalidatePath("/");
  return { ok: true, message: "Penjualan tersimpan." };
}
