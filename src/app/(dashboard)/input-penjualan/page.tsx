import SaleForm from "@/components/SaleForm";
import PageHeader from "@/components/PageHeader";
import { getProducts, getMaterials } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function InputPenjualanPage() {
  const [products, materials] = await Promise.all([getProducts(), getMaterials()]);

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let isAdmin = false;
  if (user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    isAdmin = data?.role === "admin";
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Input Penjualan" showBack />
      <p className="px-1 text-sm" style={{ color: "var(--muted)" }}>
        Total otomatis: (quantity × harga) − diskon.
      </p>
      <SaleForm products={products} materials={materials} isAdmin={isAdmin} />
    </div>
  );
}
