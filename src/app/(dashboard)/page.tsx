import PageHeader from "@/components/PageHeader";
import DashboardClient from "@/components/DashboardClient";
import { getSales, getProducts, getMaterialStock, getOperationalCosts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [sales, products, stock, costs] = await Promise.all([
    getSales(),
    getProducts(),
    getMaterialStock(),
    getOperationalCosts(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title="Teako Cups" />
      <DashboardClient sales={sales} products={products} stock={stock} costs={costs} />
    </div>
  );
}
