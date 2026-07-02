import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useHousehold(enabled: boolean) {
  return useQuery({
    queryKey: ["household"],
    enabled,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ensure_household");
      if (error) throw error;
      return data as string;
    },
  });
}
