import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShoppingCart, Loader2 } from "lucide-react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
      else setChecking(false);
    });
  }, [navigate]);

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error("שגיאה בהתחברות. נסה שוב.");
        setLoading(false);
        return;
      }
      if (result.redirected) return;
      navigate({ to: "/", replace: true });
    } catch {
      toast.error("שגיאה בהתחברות. נסה שוב.");
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-3xl bg-card p-8 shadow-[var(--shadow-soft)] border border-border/60">
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[image:var(--gradient-primary)] shadow-[var(--shadow-soft)]">
              <ShoppingCart className="h-10 w-10 text-primary-foreground" strokeWidth={2.2} />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              רשימת קניות חכמה
            </h1>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              התחבר כדי לשמור את רשימת הקניות שלך מכל מכשיר
            </p>

            <Button
              onClick={handleGoogle}
              disabled={loading}
              className="mt-8 h-14 w-full rounded-full text-base font-semibold shadow-md"
              size="lg"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <GoogleIcon />
                  <span className="mr-2">התחברות עם Google</span>
                </>
              )}
            </Button>

            <p className="mt-6 text-xs text-muted-foreground">
              בהתחברות אתה מסכים לשמור את הנתונים שלך בענן.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.7 2.5 2.4 6.8 2.4 12s4.3 9.5 9.6 9.5c5.5 0 9.2-3.9 9.2-9.3 0-.6-.06-1.1-.15-1.6H12z"
      />
    </svg>
  );
}
