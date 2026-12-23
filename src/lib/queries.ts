import { createClient } from "@/lib/supabase/server";
import type { Sale, MaterialStock, StockMovement, Product, Material } from "@/lib/types";

export async function getSales(): Promise<Sale[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("sales")
    .select("*")
    .order("tanggal_beli", { ascending: false });
  return (data as Sale[]) ?? [];
}

export async function getProducts(): Promise<Product[]> {
  const supabase = createClient();
  const { data } = await supabase.from("products").select("*").order("nama_produk");
  return (data as Product[]) ?? [];
}

export async function getMaterials(): Promise<Material[]> {
  const supabase = createClient();
  const { data } = await supabase.from("materials").select("*").order("nama_material");
  return (data as Material[]) ?? [];
}

export async function getMaterialStock(): Promise<MaterialStock[]> {
  const supabase = createClient();
  const { data } = await supabase.from("material_stock").select("*").order("nama_material");
  return (data as MaterialStock[]) ?? [];
}

export async function getCategories(domain?: "produk" | "bahan") {
  const supabase = createClient();
  let q = supabase.from("categories").select("*").order("prefix");
  if (domain) q = q.eq("domain", domain);
  const { data } = await q;
  return (data as { prefix: string; nama: string; domain: "produk" | "bahan" }[]) ?? [];
}

export async function getCostCategories() {
  const supabase = createClient();
  const { data } = await supabase.from("cost_categories").select("*").order("nama");
  return (data as import("@/lib/types").CostCategory[]) ?? [];
}

export async function getOperationalCosts() {
  const supabase = createClient();
  const { data } = await supabase
    .from("operational_costs")
    .select("*")
    .order("tanggal", { ascending: false });
  return (data as import("@/lib/types").OperationalCost[]) ?? [];
}

export async function getRecipes(id_product?: string) {
  const supabase = createClient();
  let q = supabase.from("product_recipes").select("*");
  if (id_product) q = q.eq("id_product", id_product);
  const { data } = await q;
  return (data as import("@/lib/types").Recipe[]) ?? [];
}

export async function getAddons(activeOnly = false): Promise<import("@/lib/types").Addon[]> {
  const supabase = createClient();
  let q = supabase.from("addons").select("*").order("nama");
  if (activeOnly) q = q.eq("aktif", true);
  const { data } = await q;
  return (data as import("@/lib/types").Addon[]) ?? [];
}

export async function getSalesAudit(): Promise<
  { id: string; sale_id: string | null; field: string; old_value: string | null; new_value: string | null; changed_at: string }[]
> {
  const supabase = createClient();
  const { data } = await supabase
    .from("sales_audit")
    .select("id, sale_id, field, old_value, new_value, changed_at")
    .order("changed_at", { ascending: false })
    .limit(200);
  return (data as never) ?? [];
}

export async function getStockPolicy(): Promise<"warn" | "block"> {
  const supabase = createClient();
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "stock_policy")
    .single();
  return (data?.value as "warn" | "block") ?? "warn";
}

export async function getMovements(): Promise<StockMovement[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("stock_movements")
    .select("*")
    .order("tanggal_mutasi", { ascending: false });
  return (data as StockMovement[]) ?? [];
}

// Set of sale_id yang punya add-on (untuk memblokir edit sesuai kebijakan).
export async function getSalesWithAddons(): Promise<Set<string>> {
  const supabase = createClient();
  const { data } = await supabase.from("sale_addons").select("sale_id");
  return new Set((data ?? []).map((r: { sale_id: string }) => r.sale_id));
}

// Flag estimasi per penjualan: map sale_id -> { estimated, unallocated }.
export async function getCostLayerFlags(): Promise<
  Record<string, { estimated: boolean; unallocated: number }>
> {
  const supabase = createClient();
  const { data } = await supabase
    .from("sale_cost_layers")
    .select("sale_id, is_estimated_cost, unallocated_qty");
  const map: Record<string, { estimated: boolean; unallocated: number }> = {};
  (data ?? []).forEach((r: { sale_id: string; is_estimated_cost: boolean; unallocated_qty: number }) => {
    const cur = map[r.sale_id] ?? { estimated: false, unallocated: 0 };
    cur.estimated = cur.estimated || r.is_estimated_cost;
    cur.unallocated += Number(r.unallocated_qty);
    map[r.sale_id] = cur;
  });
  return map;
}

// Batch tersisa per bahan (untuk drawer audit admin).
export async function getRemainingBatches(): Promise<import("@/lib/types").StockBatch[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("stock_batches")
    .select("*")
    .gt("qty_remaining", 0)
    .order("material_id")
    .order("received_at");
  return (data as import("@/lib/types").StockBatch[]) ?? [];
}
