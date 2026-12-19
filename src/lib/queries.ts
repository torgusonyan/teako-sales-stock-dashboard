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

export async function getMovements(): Promise<StockMovement[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("stock_movements")
    .select("*")
    .order("tanggal_mutasi", { ascending: false });
  return (data as StockMovement[]) ?? [];
}
