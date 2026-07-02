import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { listAllUsers } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({
    meta: [{ title: "פאנל ניהול · רשימת קניות חכמה" }],
  }),
});

function AdminPage() {
  const { user, loading: authLoading } = useAuthUser();
  const navigate = useNavigate();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin(user?.id);
  const fetchUsers = useServerFn(listAllUsers);

  const usersQuery = useQuery({
    queryKey: ["admin", "users"],
    enabled: !!isAdmin,
    queryFn: () => fetchUsers(),
  });

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth", replace: true });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!authLoading && !roleLoading && user && isAdmin === false) {
      navigate({ to: "/", replace: true });
    }
  }, [authLoading, roleLoading, user, isAdmin, navigate]);

  if (authLoading || roleLoading || !user || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-card/50 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[image:var(--gradient-primary)]">
              <ShieldCheck className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold">פאנל ניהול</h1>
              <p className="text-xs text-muted-foreground">משתמשים רשומים במערכת</p>
            </div>
          </div>
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link to="/">
              <ArrowRight className="h-4 w-4" />
              חזרה
            </Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-6">
        <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>
            סה״כ משתמשים: <b className="text-foreground">{usersQuery.data?.length ?? "—"}</b>
          </span>
        </div>

        {usersQuery.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : usersQuery.error ? (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            שגיאה בטעינת המשתמשים: {(usersQuery.error as Error).message}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
            <div className="hidden grid-cols-[1fr_1fr_auto_auto] gap-3 border-b border-border/60 bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground sm:grid">
              <span>אימייל</span>
              <span>שם</span>
              <span>נרשם</span>
              <span>כניסה אחרונה</span>
            </div>
            <ul className="divide-y divide-border/60">
              {(usersQuery.data ?? []).map((u) => (
                <li
                  key={u.id}
                  className="grid grid-cols-1 gap-1 px-4 py-3 text-sm sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center sm:gap-3"
                >
                  <span className="truncate font-medium">{u.email ?? "—"}</span>
                  <span className="truncate text-muted-foreground">{u.full_name ?? "—"}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {new Date(u.created_at).toLocaleDateString("he-IL")}
                  </span>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {u.last_sign_in_at
                      ? new Date(u.last_sign_in_at).toLocaleDateString("he-IL")
                      : "—"}
                  </span>
                </li>
              ))}
              {usersQuery.data?.length === 0 && (
                <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                  אין משתמשים עדיין.
                </li>
              )}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
