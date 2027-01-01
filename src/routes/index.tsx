import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ShoppingCart,
  Plus,
  Search,
  Check,
  Trash2,
  Pencil,
  LogOut,
  Copy,
  ArrowRightLeft,
  Loader2,
  Sparkles,
  Download,
  Share2,
  Ticket,
  Users,
  Link2,
  ShieldCheck,
  List,
  Layers,
  Megaphone,
  ExternalLink,
} from "lucide-react";

import { CouponsSheet } from "@/components/coupons-sheet";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useHousehold } from "@/hooks/use-household";
import { useShoppingCompletion } from "@/hooks/use-shopping-completion";
import { addedProductMessage } from "@/lib/shopping-completion";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { useIsAdmin } from "@/hooks/use-is-admin";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { getProductEmoji } from "@/lib/product-emoji";
import { getProductGroup, type ProductGroup } from "@/lib/product-group";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({ meta: [
    { title: "קניה חכמה — עגלת קניות משפחתית" },
    { name: "description", content: "רשימת קניות משותפת למשפחה, קופונים ועדכון בזמן אמת כשמסיימים קניות." },
    { property: "og:title", content: "קניה חכמה — עגלת קניות משפחתית" },
    { property: "og:description", content: "קניות משותפות ועדכון בני המשפחה בסיום הקניות." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Category = "market" | "supermarket" | "general";

type Item = {
  id: string;
  user_id: string;
  category: Category;
  name: string;
  quantity: string | null;
  note: string | null;
  is_purchased: boolean;
  created_at: string;
  updated_at: string;
};

const APP_INSTALL_URL = "https://smartcartil.lovable.app";
const NEW_SERVER_URL = "https://smartcartil.duckdns.org";

const APP_SHARE_INTRO = `👨‍👩‍👧‍👦 היי, מה קורה? אתם חייבים לראות את האפליקציה הזו לעגלת קניות חכמה.

ככה לא שוכחים אף פעם מה לקנות בסופר (והאישה לא כועסת).

לאחר כניסה ללינק, תלחצו למעלה על התקנת האפליקציה ושתפו אותה עם בן משפחה`;

const CATEGORIES: { key: Category; label: string; emoji: string }[] = [
  { key: "supermarket", label: "סופר", emoji: "🛒" },
  { key: "market", label: "שוק", emoji: "🥬" },
  { key: "general", label: "כללי", emoji: "🧺" },
];

function HomePage() {
  const { user, loading } = useAuthUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">טוען את הרשימה שלך...</p>
      </div>
    );
  }

  return <ShoppingApp userEmail={user.email ?? ""} userName={user.user_metadata?.name ?? user.user_metadata?.full_name ?? ""} />;
}

function ShoppingApp({ userEmail, userName }: { userEmail: string; userName: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [category, setCategory] = useState<Category>("supermarket");
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("");
  const [newNote, setNewNote] = useState("");
  const [search, setSearch] = useState("");
  const [editItem, setEditItem] = useState<Item | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Item | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [flatView, setFlatView] = useState(false);
  const { canInstall, showIOSHint, showInstallButton, isIOS, promptInstall } = usePwaInstall();
  const [iosOpen, setIosOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  const [couponsOpen, setCouponsOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);

  const { data: householdId } = useHousehold(true);
  const completion = useShoppingCompletion(householdId);
  const finishedAt = completion.status.data?.shopping_finished_at ?? null;
  const { user: currentUser } = useAuthUser();
  const { data: isAdmin } = useIsAdmin(currentUser?.id);



  // Accept a pending invite stored before sign-in
  useEffect(() => {
    if (!householdId) return;
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem("pending_household_invite");
    } catch {
      pending = null;
    }
    if (!pending) return;
    (async () => {
      const { error } = await supabase.rpc("accept_household_invite", { _token: pending });
      try {
        sessionStorage.removeItem("pending_household_invite");
      } catch {
        // ignore
      }
      if (error) {
        toast.error("הקישור לא תקין או שפג תוקפו");
        return;
      }
      toast.success("הצטרפת לעגלה המשפחתית 🎉");
      qc.invalidateQueries({ queryKey: ["household"] });
      qc.invalidateQueries({ queryKey: ["items"] });
    })();
  }, [householdId, qc]);

  // Realtime sync between household members
  useEffect(() => {
    if (!householdId) return;
    const channel = supabase
      .channel(`items:${householdId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shopping_items", filter: `household_id=eq.${householdId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["items"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, qc]);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["items", householdId],
    enabled: !!householdId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shopping_items")
        .select("*")
        .order("is_purchased", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Item[];
    },
  });


  const addMut = useMutation({
    mutationFn: async (payload: { name: string; quantity: string; note: string; category: Category }) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("not authenticated");
      if (!householdId) throw new Error("household not ready");
      const { error } = await supabase.from("shopping_items").insert({
        user_id: u.user.id,
        household_id: householdId,
        category: payload.category,
        name: payload.name.trim(),
        quantity: payload.quantity.trim() || null,
        note: payload.note.trim() || null,
      });
      if (error) throw error;
      // Re-read after saving so a completion from another device is not missed.
      const { data: latest } = await supabase.from("households")
        .select("shopping_finished_at").eq("id", householdId).single();
      void qc.invalidateQueries({ queryKey: ["shopping-completion", householdId] });
      return latest ? latest.shopping_finished_at : finishedAt;
    },
    onSuccess: (completionTime) => {
      qc.invalidateQueries({ queryKey: ["items"] });
      if (completionTime) toast.info(addedProductMessage(completionTime));
      else toast.success(addedProductMessage(null));
      setNewName("");
      setNewQty("");
      setNewNote("");
    },
    onError: () => toast.error("שגיאה בהוספת המוצר"),
  });

  const toggleMut = useMutation({
    mutationFn: async (item: Item) => {
      const { error } = await supabase
        .from("shopping_items")
        .update({ is_purchased: !item.is_purchased })
        .eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["items"] }),
    onError: () => toast.error("שגיאה בעדכון"),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("shopping_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
      toast.success("המוצר נמחק");
    },
    onError: () => toast.error("שגיאה במחיקה"),
  });

  const editMut = useMutation({
    mutationFn: async (payload: { id: string; name: string; quantity: string; note: string }) => {
      const { error } = await supabase
        .from("shopping_items")
        .update({
          name: payload.name.trim(),
          quantity: payload.quantity.trim() || null,
          note: payload.note.trim() || null,
        })
        .eq("id", payload.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
      toast.success("השינויים נשמרו");
      setEditItem(null);
    },
    onError: () => toast.error("שגיאה בעדכון"),
  });

  const moveMut = useMutation({
    mutationFn: async ({ item, toCategory }: { item: Item; toCategory: Category }) => {
      const { error } = await supabase
        .from("shopping_items")
        .update({ category: toCategory })
        .eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: (_data, { toCategory }) => {
      qc.invalidateQueries({ queryKey: ["items"] });
      const label = CATEGORIES.find((c) => c.key === toCategory)?.label ?? toCategory;
      toast.success(`המוצר הועבר ל${label}`);
    },
    onError: () => toast.error("שגיאה בהעברה"),
  });

  const clearPurchasedMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("shopping_items")
        .delete()
        .eq("category", category)
        .eq("is_purchased", true);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
      toast.success("המוצרים שנקנו נוקו");
      setConfirmClear(false);
    },
    onError: () => toast.error("שגיאה בניקוי"),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => i.category === category)
      .filter((i) => (q ? i.name.toLowerCase().includes(q) || (i.note ?? "").toLowerCase().includes(q) : true));
  }, [items, category, search]);

  const groupedFiltered = useMemo(() => {
    const map = new Map<string, { group: ProductGroup; items: Item[] }>();
    for (const it of filtered) {
      const g = getProductGroup(it.name);
      const entry = map.get(g.key);
      if (entry) entry.items.push(it);
      else map.set(g.key, { group: g, items: [it] });
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.group.order !== b.group.order) return a.group.order - b.group.order;
      return a.group.label.localeCompare(b.group.label, "he");
    });
  }, [filtered]);

  

  const categoryCounts = useMemo(() => {
    const counts: Record<Category, number> = { supermarket: 0, market: 0, general: 0 };
    for (const item of items) {
      if (!item.is_purchased) {
        counts[item.category] = (counts[item.category] ?? 0) + 1;
      }
    }
    return counts;
  }, [items]);

  const remaining = filtered.filter((i) => !i.is_purchased).length;
  const purchased = filtered.filter((i) => i.is_purchased).length;

  const handleAdd = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) return;
    addMut.mutate({ name: newName, quantity: newQty, note: newNote, category });
  };

  const handleSignOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const handleInstall = async () => {
    if (canInstall) {
      await promptInstall();
    } else if (isIOS || showIOSHint) {
      setIosOpen(true);
    } else {
      setManualOpen(true);
    }
  };


  const buildShareText = () => {
    const catLabel = CATEGORIES.find((c) => c.key === category)?.label ?? "";
    const list = filtered.filter((i) => !i.is_purchased);
    if (list.length === 0) return "";
    const lines = list.map((i) => {
      const parts = [i.name];
      if (i.quantity) parts.push(`(${i.quantity})`);
      if (i.note) parts.push(`— ${i.note}`);
      return `• ${parts.join(" ")}`;
    });
    return `🛒 רשימת קניות — ${catLabel}\n\n${lines.join("\n")}`;
  };

  const handleShare = async () => {
    const text = buildShareText();
    if (!text) {
      toast.error("אין מוצרים לשיתוף");
      return;
    }
    const catLabel = CATEGORIES.find((c) => c.key === category)?.label ?? "";
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: `רשימת קניות — ${catLabel}`, text });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        // fall through to WhatsApp
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const inviteUrl = inviteToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/join/${inviteToken}` : "";

  const handleCreateInvite = async () => {
    setInviteLoading(true);
    try {
      const { data, error } = await supabase.rpc("create_household_invite");
      if (error) throw error;
      setInviteToken(data as string);
    } catch {
      toast.error("לא הצלחנו ליצור קישור. נסה שוב.");
    } finally {
      setInviteLoading(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("הקישור הועתק ✅");
    } catch {
      toast.error("לא הצלחנו להעתיק");
    }
  };

  const handleShareInvite = async () => {
    if (!inviteUrl) return;
    const text = `הצטרפו לעגלת הקניות המשפחתית שלי 🛒\n${inviteUrl}`;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: "עגלה משפחתית", text, url: inviteUrl });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const handleShareApp = async () => {
    const url = APP_INSTALL_URL;
    const intro = APP_SHARE_INTRO;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: "קניה חכמה", text: `${intro}\n\n`, url });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${intro}\n\n${url}`)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const displayName = userName || userEmail.split("@")[0];
  const hasSomethingToShare = filtered.some((i) => !i.is_purchased);

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[image:var(--gradient-primary)]">
              <ShoppingCart className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold leading-tight text-foreground">
                קניה חכמה
              </h1>
              <p className="truncate text-xs text-muted-foreground">שלום, {displayName}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isAdmin && (
              <Button
                asChild
                size="sm"
                variant="secondary"
                className="rounded-full h-9 px-3 gap-1.5 font-semibold bg-primary/10 text-primary hover:bg-primary/20"
                aria-label="פאנל ניהול"
                title="פאנל ניהול"
              >
                <Link to="/admin">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">פאנל ניהול</span>
                </Link>
              </Button>
            )}
            <Button

              onClick={() => {
                setInviteOpen(true);
                if (!inviteToken) void handleCreateInvite();
              }}
              size="sm"
              variant="secondary"
              className="rounded-full h-9 px-3 gap-1.5 font-semibold"
              aria-label="הזמן בני משפחה"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">הזמן בני משפחה</span>
            </Button>
            <Button
              onClick={() => setCouponsOpen(true)}
              size="sm"
              variant="secondary"
              className="rounded-full h-9 px-3 gap-1.5 font-semibold"
              aria-label="קופונים"
            >
              <Ticket className="h-4 w-4" />
              <span className="hidden sm:inline">קופונים</span>
            </Button>
            {showInstallButton && (
              <Button
                onClick={handleInstall}
                size="sm"
                variant="secondary"
                className="rounded-full h-9 px-3 gap-1.5 font-semibold"
              >
                <Download className="h-4 w-4" />
                <span>התקן כאפליקציה</span>
              </Button>
            )}

            <Button
              onClick={handleSignOut}
              size="sm"
              variant="ghost"
              className="rounded-full h-9 w-9 p-0"
              aria-label="התנתקות"
              title="התנתקות"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-4">
        <section aria-labelledby="server-move-title" className="mb-4 space-y-4 rounded-2xl border-2 border-primary bg-primary-soft p-4 text-center shadow-[var(--shadow-card)] sm:p-5">
          <div className="flex items-center justify-center gap-2 text-foreground">
            <Megaphone className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
            <h2 id="server-move-title" className="text-lg font-extrabold">עברנו לשרת חדש</h2>
          </div>
          <p className="text-sm font-medium leading-relaxed text-foreground">לחצו על הכפתור, לכניסה לשרת החדש.</p>
          <p className="text-sm font-bold leading-relaxed text-foreground">
            האפליקציה בכתובת זו<br />
            תפסיק לעבוד בעוד מספר ימים
          </p>
          <p className="text-sm font-bold leading-relaxed text-foreground">
            יש להסיר את האפליקציה הישנה<br />
            ולהתקינה מחדש בשרת החדש
          </p>
          <Button asChild className="h-auto min-h-11 w-full whitespace-normal rounded-xl px-4 py-3 font-bold sm:w-auto">
            <a href={NEW_SERVER_URL} target="_blank" rel="noopener noreferrer">
              כניסה לשרת החדש
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </Button>
          <p className="text-sm font-bold leading-relaxed text-foreground">לא לשכוח להעביר קופונים לחשבון החדש</p>
          <a href={NEW_SERVER_URL} target="_blank" rel="noopener noreferrer" dir="ltr" className="block break-all text-center text-sm font-semibold text-foreground underline underline-offset-4">{NEW_SERVER_URL}</a>
        </section>
        <section className="mb-4 rounded-2xl border border-border bg-card p-3 shadow-[var(--shadow-card)]">
          {completion.status.isError ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-destructive">לא ניתן לטעון את סטטוס הקניות</p>
              <Button variant="outline" size="sm" onClick={() => void completion.status.refetch()}>נסה שוב</Button>
            </div>
          ) : finishedAt ? (
            <div className="space-y-3" role="status" aria-live="polite">
              <p className="text-sm font-semibold text-primary">🛍️ הקניות הסתיימו</p>
              <p className="text-sm text-foreground">
                {completion.status.data?.shopping_finished_name || "אחד מבני המשפחה"} סיים את הקניות ב־{new Date(finishedAt).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}.
              </p>
              <p className="text-xs text-muted-foreground">מוצרים שתוסיפו מעכשיו מיועדים לקנייה הבאה.</p>
              <Button size="sm" variant="outline" disabled={completion.update.isPending} onClick={() => completion.update.mutate(false)}>התחל קניות חדשות</Button>
            </div>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <p className="min-w-0 text-xs text-muted-foreground">סיימת לקנות? עדכן את בני המשפחה</p>
              <Button size="sm" className="shrink-0 rounded-full" disabled={!completion.status.data || completion.update.isPending} onClick={() => setConfirmFinish(true)}>
                <Check className="h-4 w-4" />סיימתי קניות
              </Button>
            </div>
          )}
        </section>
        <AlertDialog open={confirmFinish} onOpenChange={setConfirmFinish}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>סיימת את הקניות?</AlertDialogTitle>
              <AlertDialogDescription>כל בני המשפחה יראו שהקניות הסתיימו. המוצרים יישארו ברשימה ללא שינוי, ותוספות חדשות יהיו לקנייה הבאה.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>עדיין קונה</AlertDialogCancel>
              <AlertDialogAction disabled={completion.update.isPending} onClick={() => completion.update.mutate(true)}>כן, סיימתי קניות</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {/* Category tabs */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-card p-1.5 shadow-[var(--shadow-card)] border border-border/60">
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            const count = categoryCounts[c.key];
            return (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2.5 text-sm font-semibold transition-all",
                  active
                    ? "bg-[image:var(--gradient-primary)] text-primary-foreground shadow-md"
                    : "text-foreground/70 hover:bg-muted"
                )}
              >
                <span className="text-lg leading-none">{c.emoji}</span>
                <span className="flex items-center gap-1">
                  {c.label}
                  {count > 0 && (
                    <span
                      className={cn(
                        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      {count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Add form */}
        <form
          onSubmit={handleAdd}
          className="mt-4 rounded-2xl bg-card p-3 shadow-[var(--shadow-card)] border border-border/60"
        >
          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="מה צריך לקנות?"
              className="h-12 rounded-xl text-base bg-background"
            />
            <Button
              type="submit"
              disabled={!newName.trim() || addMut.isPending}
              className="h-12 w-12 shrink-0 rounded-xl p-0"
              aria-label="הוסף מוצר"
            >
              {addMut.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Plus className="h-5 w-5" strokeWidth={2.5} />
              )}
            </Button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Input
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              placeholder="כמות (2 ק״ג)"
              className="h-11 rounded-xl text-sm bg-background"
            />
            <Input
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="הערה (אם יש מבצע)"
              className="h-11 rounded-xl text-sm bg-background"
            />
          </div>
        </form>

        {/* Search + summary */}
        <div className="mt-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="חיפוש ברשימה"
              className="h-11 rounded-xl pr-10 bg-card"
            />
          </div>
          {purchased > 0 && (
            <Button
              onClick={() => setConfirmClear(true)}
              variant="ghost"
              size="sm"
              className="h-11 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              <span className="mr-1 hidden sm:inline">נקה מוצרים שנקנו</span>
              <span className="mr-1 sm:hidden">נקה</span>
            </Button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary sm:h-4 sm:w-4" />
            <span className="truncate text-muted-foreground">נשארו לקנייה:</span>
            <span className="shrink-0 font-bold text-foreground">{remaining}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {filtered.length > 0 && (
              <Button
                onClick={() => setFlatView((v) => !v)}
                variant="outline"
                size="sm"
                aria-pressed={flatView}
                className="h-8 min-w-[6.5rem] rounded-full gap-1 px-2 text-xs font-semibold bg-card sm:px-2.5"
              >
                {flatView ? <Layers className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
                <span>{flatView ? "לפי קטגוריות" : "כל המוצרים"}</span>
              </Button>
            )}
            {hasSomethingToShare && (
              <Button
                onClick={handleShare}
                size="sm"
                className="h-8 rounded-full gap-1 px-2 text-xs font-semibold bg-[image:var(--gradient-primary)] hover:opacity-95 sm:px-2.5"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>שתף רשימה</span>
              </Button>
            )}
          </div>
        </div>

        {/* List — grouped by product type */}
        <div className="mt-3">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-card p-8 text-center border border-dashed border-border">
              <div className="text-4xl">🧺</div>
              <p className="mt-3 text-sm text-muted-foreground">
                {search ? "לא נמצאו מוצרים" : "אין עדיין מוצרים כאן"}
              </p>
              {!search && (
                <p className="mt-1 text-xs text-muted-foreground/80">
                  הוסף מוצר כדי להתחיל
                </p>
              )}
            </div>
          ) : flatView ? (
            <ul className="space-y-2">
              {filtered.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onToggle={() => toggleMut.mutate(item)}
                  onDelete={() => setConfirmDelete(item)}
                  onEdit={() => setEditItem(item)}
                  onMove={(target) => moveMut.mutate({ item, toCategory: target })}
                />
              ))}
            </ul>
          ) : (
            <Accordion
              type="multiple"
              className="space-y-2"
            >
              {groupedFiltered.map(({ group, items: groupItems }) => {
                const total = groupItems.length;
                const bought = groupItems.filter((i) => i.is_purchased).length;
                const allBought = bought === total;
                return (
                  <AccordionItem
                    key={group.key}
                    value={group.key}
                    className="rounded-2xl border border-border/60 bg-card shadow-[var(--shadow-card)] overflow-hidden"
                  >
                    <AccordionTrigger className="px-3 py-3 hover:no-underline">
                      <div className="flex flex-1 items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg",
                            allBought ? "bg-primary text-primary-foreground" : "bg-primary-soft"
                          )}
                          aria-hidden
                        >
                          {allBought ? <Check className="h-5 w-5" strokeWidth={3} /> : group.emoji}
                        </div>
                        <div className="min-w-0 flex-1 text-right">
                          <div className="truncate text-sm font-bold text-foreground">
                            {group.label}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {allBought ? "הכול נקנה 🎉" : `${bought} מתוך ${total} נקנו`}
                          </div>
                        </div>
                        <span
                          className={cn(
                            "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold shrink-0",
                            allBought
                              ? "bg-primary/15 text-primary"
                              : "bg-primary text-primary-foreground"
                          )}
                        >
                          {total - bought}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-2 pb-2 pt-0">
                      <ul className="space-y-2">
                        {groupItems.map((item) => (
                          <ItemRow
                            key={item.id}
                            item={item}
                            onToggle={() => toggleMut.mutate(item)}
                            onDelete={() => setConfirmDelete(item)}
                            onEdit={() => setEditItem(item)}
                            onMove={(target) => moveMut.mutate({ item, toCategory: target })}
                          />
                        ))}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </div>
      </main>


      {/* Footer credit */}
      <footer className="mt-6 pb-6 text-center">
        <a
          href="https://api.whatsapp.com/send?phone=9720509943555&text=%D7%94%D7%99%D7%99%2C%20%D7%94%D7%92%D7%A2%D7%AA%D7%99%20%D7%90%D7%9C%D7%99%D7%9A%20%D7%93%D7%A8%D7%9A%20%D7%94%D7%90%D7%A4%D7%9C%D7%99%D7%A7%D7%A6%D7%99%D7%94%20%D7%9C%D7%A8%D7%A9%D7%99%D7%9E%D7%AA%20%D7%A7%D7%A0%D7%99%D7%95%D7%AA%20%D7%97%D7%9B%D7%9E%D7%94.%20%D7%90%D7%A9%D7%9E%D7%97%20%D7%9C%D7%A7%D7%91%D7%9C%20%D7%94%D7%A6%D7%A2%D7%AA%20%D7%9E%D7%97%D7%99%D7%A8%20%D7%9C%D7%A4%D7%99%D7%AA%D7%95%D7%97%20%D7%90%D7%A4%D7%9C%D7%99%D7%A7%D7%A6%D7%99%D7%94%20%D7%A2%D7%91%D7%95%D7%A8%D7%99."
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-muted-foreground hover:text-primary transition-colors"
        >
          פותח על-ידי מוטי גרופר
        </a>

        <div className="mt-3 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShareApp}
            className="h-8 gap-1.5 rounded-full border-primary/25 bg-card/70 px-3 text-xs text-primary shadow-sm hover:bg-primary-soft"
          >
            <Share2 className="h-3.5 w-3.5" />
            שיתוף אפליקציה
          </Button>
        </div>
      </footer>

      {/* Delete confirm */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק את המוצר?</AlertDialogTitle>
            <AlertDialogDescription>
              המוצר "{confirmDelete?.name}" יימחק מהרשימה.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && deleteMut.mutate(confirmDelete.id)}
              className="bg-destructive hover:bg-destructive/90"
            >
              מחק
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear purchased confirm */}
      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>לנקות מוצרים שנקנו?</AlertDialogTitle>
            <AlertDialogDescription>
              כל המוצרים שסומנו כנקנו בקטגוריה זו יימחקו.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => clearPurchasedMut.mutate()}
              className="bg-destructive hover:bg-destructive/90"
            >
              נקה
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit dialog */}
      <EditDialog
        item={editItem}
        onClose={() => setEditItem(null)}
        onSave={(payload) => editMut.mutate(payload)}
        saving={editMut.isPending}
      />

      {/* iOS install hint */}
      <Dialog open={iosOpen} onOpenChange={setIosOpen}>
        <DialogContent dir="rtl" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>התקנה באייפון</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-foreground">
            <p>כדי להתקין את האפליקציה במסך הבית של האייפון:</p>
            <ol className="list-decimal space-y-2 pr-5">
              <li>לחץ על כפתור השיתוף בסאפרי (הריבוע עם החץ למעלה).</li>
              <li>גלול מטה ובחר <b>"הוסף למסך הבית"</b> / "Add to Home Screen".</li>
              <li>אשר את שם האפליקציה ולחץ <b>הוסף</b>.</li>
            </ol>
            <p className="text-muted-foreground text-xs">
              האייקון יופיע במסך הבית והאפליקציה תיפתח במסך מלא כמו אפליקציה רגילה.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setIosOpen(false)} className="w-full">הבנתי</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual install hint (Android/desktop without prompt event) */}
      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent dir="rtl" className="max-w-[calc(100vw-2rem)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>התקנה כאפליקציה</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-foreground">
            <p>כדי להתקין את האפליקציה במסך הבית:</p>
            <ol className="list-decimal space-y-2 pr-5">
              <li>פתח את תפריט הדפדפן (שלוש נקודות בפינה העליונה).</li>
              <li>בחר <b>"הוסף למסך הבית"</b> / <b>"התקן אפליקציה"</b>.</li>
              <li>אשר את שם האפליקציה ולחץ <b>הוסף</b> / <b>התקן</b>.</li>
            </ol>
            <p className="text-muted-foreground text-xs">
              אם האפשרות לא מופיעה, נסה לרענן את הדף ולגלוש בו מספר שניות — הדפדפן מציע התקנה רק לאחר שימוש קצר.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setManualOpen(false)} className="w-full">הבנתי</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>



      {/* Family invite */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent dir="rtl" className="max-w-[calc(100vw-2rem)] sm:max-w-sm overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              עגלה משפחתית
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground leading-relaxed">
              שלח את הקישור לבן/בת משפחה. אחרי שהם יתחברו, הרשימה תהיה משותפת ותתעדכן בזמן אמת אצל כולם.
            </p>

            <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-muted/40 p-3">
              {inviteLoading || !inviteToken ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                  <span className="text-muted-foreground">יוצרים קישור...</span>
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-foreground/80">הקישור מוכן — לחצו על "העתק קישור" או "שתף בוואטסאפ".</span>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={handleCopyInvite}
                disabled={!inviteToken}
                variant="secondary"
                className="h-11 rounded-xl gap-1.5 font-semibold"
              >
                <Copy className="h-4 w-4" />
                העתק קישור
              </Button>
              <Button
                onClick={handleShareInvite}
                disabled={!inviteToken}
                className="h-11 rounded-xl gap-1.5 font-semibold bg-[image:var(--gradient-primary)] hover:opacity-95"
              >
                <Share2 className="h-4 w-4" />
                שתף בוואטסאפ
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              הקישור בתוקף ל־30 יום. כל מי שיפתח אותו ויתחבר יצטרף אוטומטית לעגלה שלך.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Coupons */}
      <CouponsSheet open={couponsOpen} onOpenChange={setCouponsOpen} />
    </div>
  );
}

function ItemRow({
  item,
  onToggle,
  onDelete,
  onEdit,
  onMove,
}: {
  item: Item;
  onToggle: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onMove: (target: Category) => void;
}) {
  const otherCategories = CATEGORIES.filter((c) => c.key !== item.category);
  return (
    <li
      className={cn(
        "group flex items-center gap-3 rounded-2xl bg-card p-3 shadow-[var(--shadow-card)] border border-border/60 transition-all",
        item.is_purchased && "opacity-60"
      )}
    >
      <button
        onClick={onToggle}
        aria-label={item.is_purchased ? "הסר סימון" : "סמן כנקנה"}
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all",
          item.is_purchased
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-background hover:border-primary"
        )}
      >
        {item.is_purchased && <Check className="h-5 w-5" strokeWidth={3} />}
      </button>

      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl",
          item.is_purchased && "grayscale opacity-60"
        )}
        aria-hidden
      >
        {getProductEmoji(item.name)}
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "truncate text-base font-semibold text-foreground",
            item.is_purchased && "line-through decoration-2 text-muted-foreground"
          )}
        >
          {item.name}
        </div>
        {(item.quantity || item.note) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            {item.quantity && (
              <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 font-medium text-foreground/80">
                {item.quantity}
              </span>
            )}
            {item.note && <span className="truncate">{item.note}</span>}
          </div>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 shrink-0 rounded-full p-0 text-muted-foreground"
            aria-label="פעולות"
          >
            <MoreDots />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={onEdit}>
            <Pencil className="h-4 w-4" />
            <span>ערוך</span>
          </DropdownMenuItem>
          {otherCategories.map((c) => (
            <DropdownMenuItem key={c.key} onClick={() => onMove(c.key)}>
              <ArrowRightLeft className="h-4 w-4" />
              <span>העבר ל{c.label}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
            <Trash2 className="h-4 w-4" />
            <span>מחק</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function MoreDots() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function EditDialog({
  item,
  onClose,
  onSave,
  saving,
}: {
  item: Item | null;
  onClose: () => void;
  onSave: (payload: { id: string; name: string; quantity: string; note: string }) => void;
  saving: boolean;
}) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (item) {
      setName(item.name);
      setQuantity(item.quantity ?? "");
      setNote(item.note ?? "");
    }
  }, [item]);

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-w-sm">
        <DialogHeader>
          <DialogTitle>עריכת מוצר</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">שם המוצר</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">כמות</label>
            <Input value={quantity} onChange={(e) => setQuantity(e.target.value)} className="h-11 rounded-xl" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">הערה</label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} className="h-11 rounded-xl" />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onClose}>ביטול</Button>
          <Button
            onClick={() => item && name.trim() && onSave({ id: item.id, name, quantity, note })}
            disabled={!name.trim() || saving}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "שמור"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
