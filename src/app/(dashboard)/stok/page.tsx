import StockDashboard from "@/components/StockDashboard";
import { getMaterialStock } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function StokPage() {
  const stock = await getMaterialStock();
  return <StockDashboard stock={stock} />;
}
