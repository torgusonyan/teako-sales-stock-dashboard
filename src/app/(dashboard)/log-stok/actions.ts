"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function requireEditor(supabase: ReturnType<typeof createClient>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return data?.role === "editor" || data?.role === "admin";
}

// Hapus stok-masuk (hanya bila batch belum terpakai — dijaga di DB).
export async function deleteStockIn(formData: FormData) {
  const supabase = createClient();
  if (!(await requireEditor(supabase)))
    return { ok: false, message: "Hanya editor/admin." };

  const id = String(formData.get("id") || "");
  const alasan = String(formData.get("alasan") || "").trim() || null;
  const { error } = await supabase.rpc("delete_stockin", {
    p_movement_id: id,
    p_alasan: alasan,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-stok");
  revalidatePath("/stok");
  revalidatePath("/");
  return { ok: true, message: "Stok-masuk dihapus." };
}

// Koreksi stok: tambah / kurangi.
export async function correctStock(formData: FormData) {
  const supabase = createClient();
  if (!(await requireEditor(supabase)))
    return { ok: false, message: "Hanya editor/admin." };

  const p_material = String(formData.get("id_material") || "");
  const p_arah = String(formData.get("arah") || "");
  const p_qty = Number(formData.get("qty") || 0);
  const ucRaw = Number(formData.get("unit_cost") || 0);
  const p_unit_cost = ucRaw > 0 ? ucRaw : null;
  const p_alasan = String(formData.get("alasan") || "").trim() || null;

  if (!p_material) return { ok: false, message: "Pilih bahan." };
  if (p_arah !== "in" && p_arah !== "out")
    return { ok: false, message: "Pilih arah koreksi." };
  if (!(p_qty > 0)) return { ok: false, message: "Qty harus > 0." };

  const { error } = await supabase.rpc("correct_stock", {
    p_material,
    p_arah,
    p_qty,
    p_unit_cost,
    p_alasan,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/log-stok");
  revalidatePath("/stok");
  revalidatePath("/");
  return { ok: true, message: "Koreksi stok tersimpan." };
}
