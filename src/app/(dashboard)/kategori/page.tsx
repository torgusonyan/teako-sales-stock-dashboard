import PageHeader from "@/components/PageHeader";
import CategoryForm from "@/components/CategoryForm";
import CategoryRow from "@/components/CategoryRow";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function KategoriPage() {
  const cats = await getCategories();
  const produk = cats.filter((c) => c.domain === "produk");
  const bahan = cats.filter((c) => c.domain === "bahan");

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Kategori" showBack />

      <CategoryForm />

      <Section title="Kategori Produk" list={produk} />
      <Section title="Kategori Bahan" list={bahan} />

      <div className="card text-xs" style={{ color: "var(--muted)" }}>
        Kategori yang masih dipakai produk/bahan tidak bisa dihapus.
      </div>
    </div>
  );
}

function Section({
  title,
  list,
}: {
  title: string;
  list: { prefix: string; nama: string; domain: string }[];
}) {
  return (
    <div className="space-y-2" data-group>
      <div className="px-1 text-xs font-semibold" style={{ color: "var(--muted)" }}>
        {title}
      </div>
      {list.map((c) => (
        <CategoryRow key={`${c.prefix}-${c.domain}`} prefix={c.prefix} nama={c.nama} domain={c.domain} />
      ))}
      {list.length === 0 && (
        <div className="card text-sm" style={{ color: "var(--muted)" }}>
          Belum ada kategori.
        </div>
      )}
    </div>
  );
}
