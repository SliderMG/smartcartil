import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function useShoppingCompletion(householdId: string | undefined) {
  const qc = useQueryClient();
  const queryKey = ["shopping-completion", householdId];
  const status = useQuery({
    queryKey,
    enabled: !!householdId,
    queryFn: async () => {
      if (!householdId) throw new Error("household not ready");
      const { data, error } = await supabase.from("households")
        .select("shopping_finished_at, shopping_finished_name")
        .eq("id", householdId).single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!householdId) return;
    const key = ["shopping-completion", householdId];
    const channel = supabase.channel(`completion:${householdId}:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "households", filter: `id=eq.${householdId}` }, () => {
        void qc.invalidateQueries({ queryKey: key });
      })
      .subscribe((state) => {
        if (state === "SUBSCRIBED") void qc.invalidateQueries({ queryKey: key });
      });
    return () => { void supabase.removeChannel(channel); };
  }, [householdId, qc]);

  const update = useMutation({
    mutationFn: async (finished: boolean) => {
      if (!householdId) throw new Error("household not ready");
      const { error } = await supabase.rpc("set_shopping_completion", {
        _household_id: householdId, _finished: finished,
      });
      if (error) throw error;
    },
    onSuccess: async (_data, finished) => {
      await qc.invalidateQueries({ queryKey });
      toast.success(finished ? "הקניות הסתיימו — העגלה עודכנה לכל בני המשפחה" : "התחיל סבב קניות חדש");
    },
    onError: () => toast.error("לא ניתן לעדכן את סטטוס הקניות. נסו שוב."),
  });
  return { status, update };
}