import SaleForm from "@/components/SaleForm";
import PageHeader from "@/components/PageHeader";
import { getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function InputPenjualanPage() {
  const products = await getProducts();
  return (
    <div className="space-y-4">
      <PageHeader title="Input Penjualan" showBack />
      <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>
        Total otomatis: (quantity × harga) − diskon.
      </p>
      <SaleForm products={products} />
    </div>
  );
}
