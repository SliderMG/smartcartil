import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, ShieldCheck, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { listAllUsers, type AdminUserRow } from "@/lib/admin.functions";
import { getUserLinks, deleteUsers } from "@/lib/admin-users.functions";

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
  const [target, setTarget] = useState<AdminUserRow | null>(null);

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
                  className="grid grid-cols-1 gap-1 px-4 py-3 text-sm sm:grid-cols-[1fr_1fr_auto_auto_auto] sm:items-center sm:gap-3"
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
                  {u.id !== user.id ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      aria-label="מחק משתמש"
                      onClick={() => setTarget(u)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : (
                    <span className="w-8" />
                  )}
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
      <DeleteUserDialog target={target} onClose={() => setTarget(null)} />
    </main>
  );
}

function DeleteUserDialog({ target, onClose }: { target: AdminUserRow | null; onClose: () => void }) {
  const qc = useQueryClient();
  const fetchLinks = useServerFn(getUserLinks);
  const doDelete = useServerFn(deleteUsers);
  const [alsoDelete, setAlsoDelete] = useState<Record<string, boolean>>({});
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState(false);

  const links = useQuery({
    queryKey: ["admin", "links", target?.id],
    enabled: !!target,
    queryFn: () => fetchLinks({ data: { userId: target!.id } }),
  });

  useEffect(() => {
    setAlsoDelete({});
    setBlock(false);
  }, [target?.id]);

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const ids = [target.id, ...Object.keys(alsoDelete).filter((k) => alsoDelete[k])];
      await doDelete({ data: { userIds: ids, blockEmails: block } });
      toast.success(ids.length > 1 ? `נמחקו ${ids.length} חשבונות` : "החשבון נמחק");
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      onClose();
    } catch (e) {
      toast.error("שגיאה במחיקה: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog open={!!target} onOpenChange={(o) => !o && !busy && onClose()}>
      <AlertDialogContent dir="rtl" className="max-w-[calc(100vw-2rem)] sm:max-w-md">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>מחיקת משתמש</AlertDialogTitle>
          <AlertDialogDescription className="break-all">
            למחוק את החשבון <b>{target?.email}</b>? הפעולה אינה הפיכה.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 text-sm">
          {links.isLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> בודק חשבונות מקושרים...
            </div>
          ) : (links.data?.length ?? 0) > 0 ? (
            <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
              <p className="mb-2 font-medium">
                החשבון מקושר לעגלה משותפת עם {links.data!.length} משתמשים נוספים. למחוק גם אותם?
              </p>
              <div className="space-y-2">
                {links.data!.map((l) => (
                  <label key={l.id} className="flex items-center gap-2">
                    <Checkbox
                      checked={!!alsoDelete[l.id]}
                      onCheckedChange={(v) => setAlsoDelete((s) => ({ ...s, [l.id]: v === true }))}
                    />
                    <span className="break-all">{l.email ?? l.id}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">החשבון אינו מקושר למשתמשים נוספים.</p>
          )}

          <label className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
            <Checkbox checked={block} onCheckedChange={(v) => setBlock(v === true)} className="mt-0.5" />
            <span>לחסום את כתובת המייל (וגם של המקושרים שנבחרו) מפני רישום מחדש</span>
          </label>
        </div>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel disabled={busy}>ביטול</AlertDialogCancel>
          <Button variant="destructive" disabled={busy || links.isLoading} onClick={confirm}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            מחק
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
