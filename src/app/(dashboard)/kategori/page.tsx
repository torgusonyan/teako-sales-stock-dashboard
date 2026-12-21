import PageHeader from "@/components/PageHeader";
import DeleteButton from "@/components/DeleteButton";
import CategoryForm from "@/components/CategoryForm";
import SearchBox from "@/components/SearchBox";
import { getCategories } from "@/lib/queries";
import { deleteCategory } from "./actions";

export const dynamic = "force-dynamic";

export default async function KategoriPage() {
  const cats = await getCategories();
  const produk = cats.filter((c) => c.domain === "produk");
  const bahan = cats.filter((c) => c.domain === "bahan");

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Kategori" showBack />

      <CategoryForm />

      <SearchBox scope="kategori-list" placeholder="Cari kategori (prefix / nama)…" />

      <div id="kategori-list" className="space-y-4">
        <Section title="Kategori Produk" list={produk} />
        <Section title="Kategori Bahan" list={bahan} />
      </div>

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
        <div key={c.prefix} data-search={`${c.prefix} ${c.nama} ${c.domain}`} className="card flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">{c.prefix}</div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {c.nama}
            </div>
          </div>
          <DeleteButton
            action={deleteCategory}
            id={c.prefix}
            idField="prefix"
            extra={{ domain: c.domain }}
            confirmText={`Hapus kategori ${c.prefix} (${c.nama}) — ${c.domain}?`}
          />
        </div>
      ))}
      {list.length === 0 && (
        <div className="card text-sm" style={{ color: "var(--muted)" }}>
          Belum ada kategori.
        </div>
      )}
    </div>
  );
}
