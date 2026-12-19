import StockForm from "@/components/StockForm";
import PageHeader from "@/components/PageHeader";
import { getMaterials } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function InputStokPage() {
  const materials = await getMaterials();
  return (
    <div className="space-y-4">
      <PageHeader title="Input Stok" showBack />
      <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>
        Sisa stok &amp; status dihitung otomatis dari masuk − keluar.
      </p>
      <StockForm materials={materials} />
    </div>
  );
}
