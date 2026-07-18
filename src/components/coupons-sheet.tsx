import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Ticket,
  Plus,
  Trash2,
  Loader2,
  Image as ImageIcon,
  Tag,
  Wallet,
  X,
  Store,
  Eye,
  Pencil,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { cn } from "@/lib/utils";

type Coupon = {
  id: string;
  user_id: string;
  business_name: string;
  code: string | null;
  credit_amount: number | null;
  image_path: string | null;
  note: string | null;
  created_at: string;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function CouponsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [formCoupon, setFormCoupon] = useState<Coupon | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewCoupon, setViewCoupon] = useState<Coupon | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Coupon | null>(null);

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ["coupons"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Coupon[];
    },
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    const channel = supabase
      .channel("coupons-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "coupons" },
        () => qc.invalidateQueries({ queryKey: ["coupons"] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [open, qc]);

  const deleteMut = useMutation({
    mutationFn: async (c: Coupon) => {
      if (c.image_path) {
        await supabase.storage.from("coupons").remove([c.image_path]);
      }
      const { error } = await supabase.from("coupons").delete().eq("id", c.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["coupons"] });
      toast.success("הקופון נמחק");
      setConfirmDelete(null);
    },
    onError: () => toast.error("שגיאה במחיקה"),
  });

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" dir="rtl" className="w-full sm:max-w-md flex flex-col p-0">
          <SheetHeader className="px-5 pt-5 pb-3 border-b border-border/60">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[image:var(--gradient-primary)]">
                <Ticket className="h-5 w-5 text-primary-foreground" />
              </div>
              הקופונים שלי
            </SheetTitle>
          </SheetHeader>

          <div className="px-5 py-3">
            <Button
              onClick={() => { setFormCoupon(null); setFormOpen(true); }}
              className="w-full h-12 rounded-xl font-semibold"
              size="lg"
            >
              <Plus className="h-5 w-5" strokeWidth={2.5} />
              <span>הוסף קופון חדש</span>
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-6">
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : coupons.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center">
                <div className="text-4xl">🎟️</div>
                <p className="mt-3 text-sm font-semibold text-foreground">אין עדיין קופונים</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  הוסף קופון של סופר, מסעדה או כל עסק אחר
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {coupons.map((c) => (
                  <CouponCard
                    key={c.id}
                    coupon={c}
                    onView={() => setViewCoupon(c)}
                    onEdit={() => { setFormCoupon(c); setFormOpen(true); }}
                    onDelete={() => setConfirmDelete(c)}
                  />
                ))}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <CouponFormDialog open={formOpen} coupon={formCoupon} onClose={() => setFormOpen(false)} />
      <ViewCouponDialog coupon={viewCoupon} onClose={() => setViewCoupon(null)} />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק את הקופון?</AlertDialogTitle>
            <AlertDialogDescription>
              הקופון של "{confirmDelete?.business_name}" יימחק לצמיתות.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && deleteMut.mutate(confirmDelete)}
              className="bg-destructive hover:bg-destructive/90"
            >
              מחק
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function CouponCard({
  coupon,
  onView,
  onEdit,
  onDelete,
}: {
  coupon: Coupon;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="rounded-2xl bg-card p-3 shadow-[var(--shadow-card)] border border-border/60">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
          <Store className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-bold text-foreground">
            {coupon.business_name}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {coupon.code && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary text-primary-foreground px-2.5 py-0.5 text-xs font-bold font-mono tracking-wider">
                <Tag className="h-3 w-3" /> {coupon.code}
              </span>
            )}
            {coupon.credit_amount != null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent text-accent-foreground px-2.5 py-0.5 text-xs font-bold">
                <Wallet className="h-3 w-3" /> ₪{Number(coupon.credit_amount).toLocaleString("he-IL")}
              </span>
            )}
            {coupon.image_path && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground px-2.5 py-0.5 text-xs font-semibold">
                <ImageIcon className="h-3 w-3" /> תמונה
              </span>
            )}
          </div>
          {coupon.note && (
            <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{coupon.note}</p>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <Button variant="ghost" size="sm" className="h-8 w-8 rounded-full p-0" onClick={onView} aria-label="צפייה">
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 rounded-full p-0 text-primary hover:bg-primary/10 hover:text-primary" onClick={onEdit} aria-label="ערוך">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 rounded-full p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onDelete}
            aria-label="מחק"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}


function CouponFormDialog({
  open,
  coupon,
  onClose,
}: {
  open: boolean;
  coupon: Coupon | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!coupon;
  const [businessName, setBusinessName] = useState("");
  const [code, setCode] = useState("");
  const [credit, setCredit] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [existingImagePath, setExistingImagePath] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (coupon) {
      setBusinessName(coupon.business_name);
      setCode(coupon.code ?? "");
      setCredit(coupon.credit_amount != null ? String(coupon.credit_amount) : "");
      setNote(coupon.note ?? "");
      setExistingImagePath(coupon.image_path);
      setRemoveExistingImage(false);
      setFile(null);
      if (coupon.image_path) {
        supabase.storage
          .from("coupons")
          .createSignedUrl(coupon.image_path, 3600)
          .then(({ data }) => setExistingImageUrl(data?.signedUrl ?? null));
      } else {
        setExistingImageUrl(null);
      }
    } else {
      setBusinessName("");
      setCode("");
      setCredit("");
      setNote("");
      setFile(null);
      setExistingImagePath(null);
      setExistingImageUrl(null);
      setRemoveExistingImage(false);
    }
  }, [open, coupon]);

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  const handleFile = (f: File | null) => {
    if (!f) {
      setFile(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(f.type)) {
      toast.error("סוג קובץ לא נתמך. השתמש בתמונה (JPG/PNG/WEBP).");
      return;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      toast.error("הקובץ גדול מדי (מעל 5MB).");
      return;
    }
    setFile(f);
    setRemoveExistingImage(true);
  };

  const handleSave = async () => {
    const name = businessName.trim();
    if (!name) {
      toast.error("יש להזין שם עסק");
      return;
    }
    if (name.length > 100) {
      toast.error("שם עסק ארוך מדי");
      return;
    }
    const creditNum = credit.trim() ? Number(credit) : null;
    if (creditNum != null && (!Number.isFinite(creditNum) || creditNum < 0)) {
      toast.error("סכום זיכוי לא תקין");
      return;
    }
    const keepingImage = !!existingImagePath && !removeExistingImage;
    if (!code.trim() && creditNum == null && !file && !keepingImage) {
      toast.error("הוסף לפחות קוד, סכום זיכוי או תמונה");
      return;
    }

    setSaving(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("not authed");

      let newImagePath: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        newImagePath = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("coupons")
          .upload(newImagePath, file, { contentType: file.type, upsert: false });
        if (upErr) throw upErr;
      }

      const finalImagePath = file
        ? newImagePath
        : removeExistingImage
          ? null
          : existingImagePath;

      if (isEdit && coupon) {
        const { error } = await supabase
          .from("coupons")
          .update({
            business_name: name,
            code: code.trim() || null,
            credit_amount: creditNum,
            image_path: finalImagePath,
            note: note.trim() || null,
          })
          .eq("id", coupon.id);
        if (error) throw error;
        if (existingImagePath && existingImagePath !== finalImagePath) {
          await supabase.storage.from("coupons").remove([existingImagePath]);
        }
        toast.success("הקופון עודכן");
      } else {
        const { data: hidData, error: hErr } = await supabase.rpc("ensure_household");
        if (hErr || !hidData) throw hErr ?? new Error("no household");

        const { error } = await supabase.from("coupons").insert({
          user_id: u.user.id,
          household_id: hidData as string,
          business_name: name,
          code: code.trim() || null,
          credit_amount: creditNum,
          image_path: finalImagePath,
          note: note.trim() || null,
        });
        if (error) throw error;
        toast.success("הקופון נשמר");
      }

      qc.invalidateQueries({ queryKey: ["coupons"] });
      onClose();
    } catch (e) {
      console.error(e);
      toast.error(isEdit ? "שגיאה בעדכון הקופון" : "שגיאה בשמירת הקופון");
    } finally {
      setSaving(false);
    }
  };

  const showingExistingImage = !!existingImagePath && !removeExistingImage && !file;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent dir="rtl" className="max-w-md max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "עריכת קופון" : "קופון חדש"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              שם העסק <span className="text-destructive">*</span>
            </label>
            <Input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="שופרסל / רמי לוי / מסעדת X"
              className="h-11 rounded-xl"
              maxLength={100}
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              תמונת קופון (לא חובה)
            </label>
            {file ? (
              <div className="relative rounded-xl border border-border overflow-hidden">
                <img
                  src={URL.createObjectURL(file)}
                  alt="תצוגה מקדימה"
                  className="w-full h-40 object-contain bg-muted"
                />
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 shadow-md hover:bg-background"
                  aria-label="הסר תמונה"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : showingExistingImage ? (
              <div className="relative rounded-xl border border-border overflow-hidden">
                {existingImageUrl ? (
                  <img
                    src={existingImageUrl}
                    alt="תמונת קופון"
                    className="w-full h-40 object-contain bg-muted"
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-muted">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setRemoveExistingImage(true)}
                  className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 shadow-md hover:bg-background"
                  aria-label="הסר תמונה"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-6 cursor-pointer hover:bg-muted transition-colors">
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">העלה תמונה</span>
                <span className="text-xs text-muted-foreground">JPG / PNG / WEBP · עד 5MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              קוד קופון (לא חובה)
            </label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ABC123"
              className="h-11 rounded-xl font-mono tracking-wide"
              maxLength={80}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              סכום זיכוי בש״ח (לא חובה)
            </label>
            <Input
              value={credit}
              onChange={(e) => setCredit(e.target.value)}
              placeholder="50"
              inputMode="decimal"
              className="h-11 rounded-xl"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              הערה (לא חובה)
            </label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="תוקף עד, תנאים..."
              className="min-h-20 rounded-xl resize-none"
              maxLength={300}
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={handleClose} disabled={saving}>
            ביטול
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : isEdit ? "עדכן קופון" : "שמור קופון"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function ViewCouponDialog({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const { data: signedUrl } = useQuery({
    queryKey: ["coupon-image", coupon?.image_path],
    queryFn: async () => {
      if (!coupon?.image_path) return null;
      const { data, error } = await supabase.storage
        .from("coupons")
        .createSignedUrl(coupon.image_path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
    enabled: !!coupon?.image_path,
  });

  const copyCode = async () => {
    if (!coupon?.code) return;
    try {
      await navigator.clipboard.writeText(coupon.code);
      toast.success("הקוד הועתק");
    } catch {
      toast.error("לא ניתן להעתיק");
    }
  };

  return (
    <Dialog open={!!coupon} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-w-md max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-primary" />
            {coupon?.business_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {coupon?.image_path && (
            <div className="rounded-xl overflow-hidden border border-border bg-muted">
              {signedUrl ? (
                <img src={signedUrl} alt="קופון" className="w-full max-h-[50vh] object-contain" />
              ) : (
                <div className="flex h-40 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
          )}

          {coupon?.code && (
            <button
              onClick={copyCode}
              className={cn(
                "w-full rounded-xl border-2 border-dashed border-primary bg-primary-soft p-4 text-center",
                "hover:bg-primary/20 transition-colors"
              )}
            >
              <div className="text-xs font-semibold text-muted-foreground">קוד קופון (הקש להעתקה)</div>
              <div className="mt-1 text-2xl font-bold font-mono tracking-widest text-foreground break-all">
                {coupon.code}
              </div>
            </button>
          )}

          {coupon?.credit_amount != null && (
            <div className="rounded-xl bg-accent p-4 text-center">
              <div className="text-xs font-semibold text-accent-foreground/70">סכום זיכוי</div>
              <div className="mt-1 text-2xl font-bold text-accent-foreground">
                ₪{Number(coupon.credit_amount).toLocaleString("he-IL")}
              </div>
            </div>
          )}

          {coupon?.note && (
            <div className="rounded-xl bg-muted p-3">
              <div className="text-xs font-semibold text-muted-foreground mb-1">הערה</div>
              <p className="text-sm text-foreground whitespace-pre-wrap">{coupon.note}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button onClick={onClose} className="w-full">סגור</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
