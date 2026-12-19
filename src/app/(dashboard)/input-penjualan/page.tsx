import SaleForm from "@/components/SaleForm";
import { getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function InputPenjualanPage() {
  const products = await getProducts();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Input Penjualan</h1>
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        Total otomatis dihitung: (quantity × harga satuan) − diskon.
      </p>
      <SaleForm products={products} />
    </div>
  );
}
