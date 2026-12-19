import SalesDashboard from "@/components/SalesDashboard";
import { getSales, getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PenjualanPage() {
  const [sales, products] = await Promise.all([getSales(), getProducts()]);
  return <SalesDashboard sales={sales} products={products} />;
}
