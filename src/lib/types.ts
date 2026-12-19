export type PaymentType = "tunai" | "kredit" | "transfer";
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
  tanggal_beli: string;
  tipe_pembayaran: PaymentType;
  bank_tujuan: string | null;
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
