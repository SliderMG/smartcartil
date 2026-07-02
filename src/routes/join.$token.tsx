import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/join/$token")({
  component: JoinPage,
});

function JoinPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState("מצרפים אותך לעגלה המשפחתית...");

  useEffect(() => {
    let cancelled = false;

    const accept = async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        // Save token and send to sign-in
        try {
          sessionStorage.setItem("pending_household_invite", token);
        } catch {
          // ignore
        }
        setMessage("צריך להתחבר תחילה כדי להצטרף...");
        navigate({ to: "/auth", replace: true });
        return;
      }
      const { error } = await supabase.rpc("accept_household_invite", { _token: token });
      if (cancelled) return;
      if (error) {
        toast.error("הקישור לא תקין או שפג תוקפו");
        navigate({ to: "/", replace: true });
        return;
      }
      try {
        sessionStorage.removeItem("pending_household_invite");
      } catch {
        // ignore
      }
      toast.success("הצטרפת לעגלה המשפחתית 🎉");
      navigate({ to: "/", replace: true });
    };

    accept();
    return () => {
      cancelled = true;
    };
  }, [token, navigate]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[image:var(--gradient-primary)]">
          <Users className="h-8 w-8 text-primary-foreground" />
        </div>
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </main>
  );
}
