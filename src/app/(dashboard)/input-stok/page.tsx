import StockForm from "@/components/StockForm";
import { getMaterials } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function InputStokPage() {
  const materials = await getMaterials();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Input Stok (Mutasi Material)</h1>
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        Sisa stok &amp; status dihitung otomatis dari total masuk − keluar.
      </p>
      <StockForm materials={materials} />
    </div>
  );
}
