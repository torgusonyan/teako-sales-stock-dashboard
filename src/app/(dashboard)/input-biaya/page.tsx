import PageHeader from "@/components/PageHeader";
import CostForm from "@/components/CostForm";
import { getCostCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function InputBiayaPage() {
  const categories = await getCostCategories();
  return (
    <div className="space-y-4">
      <PageHeader title="Input Biaya Operasional" showBack />
      <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>
        Pilih kategori untuk mengisi otomatis, atau ketik manual.
      </p>
      <CostForm categories={categories} />
    </div>
  );
}
