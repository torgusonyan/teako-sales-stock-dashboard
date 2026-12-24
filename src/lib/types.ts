export type PaymentType = "qris" | "tunai";
export type StockStatus = "aman" | "menipis" | "habis";
export type Role = "admin" | "editor" | "viewer";

export interface Product {
  id_product: string;
  nama_produk: string;
  tipe_produk: string | null;
  harga_modal: number;
  harga_jual: number;
  kategori: string | null;
}

export interface Sale {
  id: string;
  id_product: string | null;
  nomor_penjualan: string | null;
  quantity: number;
  discount: number;
  harga_satuan: number;
  total: number;
  addons_total: number;
  tanggal_beli: string;
  tipe_pembayaran: PaymentType;
  remarks: string | null;
  hpp_snapshot: number | null;
}

export interface Material {
  id_material: string;
  nama_material: string;
  tipe_material: string | null;
  satuan: string | null;
  harga_satuan: number;
  stok_minimum: number;
  lokasi_penyimpanan: string | null;
  kategori: string | null;
}

export interface StockMovement {
  id: string;
  id_material: string;
  quantity_masuk: number;
  quantity_keluar: number;
  keperluan: string | null;
  tanggal_pembelian: string | null;
  tanggal_pengiriman: string | null;
  tanggal_tiba: string | null;
  tanggal_mutasi: string;
  catatan: string | null;
  tipe_mutasi: string;
}

export interface MaterialStock {
  id_material: string;
  nama_material: string;
  tipe_material: string | null;
  satuan: string | null;
  harga_satuan: number;
  stok_minimum: number;
  lokasi_penyimpanan: string | null;
  total_masuk: number;
  total_keluar: number;
  quantity_left: number;
  status_stok: StockStatus;
}

export interface Profile {
  id: string;
  full_name: string | null;
  role: Role;
}

export interface Category {
  prefix: string;
  nama: string;
  domain: "produk" | "bahan";
}

export type CostType = "harian" | "mingguan" | "bulanan" | "tahunan" | "sekali";

export interface CostCategory {
  id: string;
  nama: string;
  tipe: CostType;
  default_nominal: number;
  catatan: string | null;
  aktif: boolean;
}

export interface OperationalCost {
  id: string;
  category_id: string | null;
  nama_biaya: string;
  nominal: number;
  tipe_pembayaran: "tunai" | "qris";
  keterangan: string | null;
  catatan: string | null;
  tanggal: string;
}

export interface Recipe {
  id: string;
  id_product: string;
  id_material: string;
  qty_used: number;
}

export interface Addon {
  id: string;
  nama: string;
  harga_jual: number;
  id_material: string;
  qty_used: number;
  satuan: string | null;
  aktif: boolean;
}

export interface StockBatch {
  id: string;
  material_id: string;
  mutation_id: string | null;
  qty_received: number;
  qty_remaining: number;
  unit_cost: number;
  received_at: string;
  created_at: string;
}

export interface SaleCostLayer {
  id: string;
  sale_id: string;
  material_id: string;
  batch_id: string | null;
  qty_deducted: number;
  unit_cost_snapshot: number;
  subtotal_cost: number;
  is_estimated_cost: boolean;
  unallocated_qty: number;
  created_at: string;
}
