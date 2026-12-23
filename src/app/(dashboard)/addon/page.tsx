import PageHeader from "@/components/PageHeader";
import AddonForm from "@/components/AddonForm";
import AddonRow from "@/components/AddonRow";
import SearchBox from "@/components/SearchBox";
import { getAddons, getMaterials } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AddonPage() {
  const [addons, materials] = await Promise.all([getAddons(), getMaterials()]);

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Add-on" showBack />

      <AddonForm materials={materials} />

      <SearchBox scope="addon-list" placeholder="Cari add-on…" />
      <div id="addon-list" className="space-y-3">
        {addons.map((a) => (
          <div key={a.id} data-search={`${a.nama} ${a.id_material}`}>
            <AddonRow a={a} materials={materials} />
          </div>
        ))}
        {addons.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada add-on. Tambahkan di atas.
          </div>
        )}
      </div>
    </div>
  );
}
