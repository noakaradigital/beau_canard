"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    router.push("/auth/login");
  };

  return (
    <Button
      variant="outline"
      className="border-brand-navy/20 bg-white/70 text-brand-navy hover:bg-white hover:text-brand-navy"
      onClick={logout}
    >
      Keluar
    </Button>
  );
}
