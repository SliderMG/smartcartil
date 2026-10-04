import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { enforceNotBlocked } from "@/lib/admin-users.functions";

const checked = new Set<string>();

async function checkBlocked(u: User | null) {
  if (!u || checked.has(u.id)) return;
  checked.add(u.id);
  try {
    const r = await enforceNotBlocked();
    if (r.blocked) {
      await supabase.auth.signOut();
      toast.error("כתובת המייל הזו חסומה לרישום");
      window.location.href = "/auth";
    }
  } catch {
    checked.delete(u.id);
  }
}

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
      checkBlocked(data.user);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      checkBlocked(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { user, loading };
}
