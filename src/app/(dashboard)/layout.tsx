import BottomNav from "@/components/BottomNav";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let role = "viewer";
  if (user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    role = data?.role ?? "viewer";
  }

  return (
    <div className="min-h-screen">
      {/* kontainer mobile-first, terpusat di layar lebar */}
      <div className="mx-auto w-full max-w-[520px] px-4 pb-28 pt-5 lg:max-w-4xl">
        {children}
      </div>
      <BottomNav />
      {/* indikator peran kecil, opsional */}
      <div className="pointer-events-none fixed left-1/2 top-2 z-30 -translate-x-1/2 text-[10px]" style={{ color: "var(--muted)" }}>
        {user?.email ? `${user.email} · ${role}` : ""}
      </div>
    </div>
  );
}
