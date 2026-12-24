import PageHeader from "@/components/PageHeader";
import CorrectStockForm from "@/components/CorrectStockForm";
import { getMaterials } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function KoreksiStokPage() {
  const materials = await getMaterials();
  return (
    <div className="space-y-4">
      <PageHeader title="Koreksi Stok" showBack />
      <CorrectStockForm materials={materials} />
    </div>
  );
}
