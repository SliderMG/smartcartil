import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Ctx = { supabase: any; userId: string };

async function assertAdmin(context: Ctx) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}

export type LinkedUser = { id: string; email: string | null };

export const getUserLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: m } = await supabaseAdmin
      .from("household_members")
      .select("household_id")
      .eq("user_id", data.userId)
      .maybeSingle();
    if (!m) return [] as LinkedUser[];
    const { data: others } = await supabaseAdmin
      .from("household_members")
      .select("user_id")
      .eq("household_id", m.household_id)
      .neq("user_id", data.userId);
    const result: LinkedUser[] = [];
    for (const o of others ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(o.user_id);
      result.push({ id: o.user_id, email: u.user?.email ?? null });
    }
    return result;
  });

export const deleteUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ userIds: z.array(z.string().uuid()).min(1).max(50), blockEmails: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    if (data.userIds.includes(context.userId)) throw new Error("לא ניתן למחוק את החשבון שלך");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = data.userIds;

    for (const id of ids) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(id);
      const email = u.user?.email?.toLowerCase();

      const { data: m } = await supabaseAdmin
        .from("household_members").select("household_id").eq("user_id", id).maybeSingle();
      await supabaseAdmin.from("household_members").delete().eq("user_id", id);

      if (m) {
        const hid = m.household_id;
        const { data: rest } = await supabaseAdmin
          .from("household_members").select("user_id").eq("household_id", hid).limit(1);
        const heir = rest?.[0]?.user_id;
        if (heir) {
          await supabaseAdmin.from("shopping_items").update({ user_id: heir }).eq("user_id", id);
          await supabaseAdmin.from("coupons").update({ user_id: heir }).eq("user_id", id);
          await supabaseAdmin.from("household_invites").update({ created_by: heir }).eq("created_by", id);
          await supabaseAdmin.from("households").update({ created_by: heir }).eq("created_by", id);
        } else {
          await supabaseAdmin.from("shopping_items").delete().eq("household_id", hid);
          await supabaseAdmin.from("coupons").delete().eq("household_id", hid);
          await supabaseAdmin.from("household_invites").delete().eq("household_id", hid);
          await supabaseAdmin.from("households").delete().eq("id", hid);
        }
      }
      await supabaseAdmin.from("shopping_items").delete().eq("user_id", id);
      await supabaseAdmin.from("coupons").delete().eq("user_id", id);
      await supabaseAdmin.from("user_roles").delete().eq("user_id", id);

      const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
      if (error) throw new Error(error.message);

      if (data.blockEmails && email) {
        await supabaseAdmin
          .from("blocked_emails")
          .upsert({ email, blocked_by: context.userId });
      }
    }
    return { ok: true };
  });

export const enforceNotBlocked = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const email = u.user?.email?.toLowerCase();
    if (!email) return { blocked: false };
    const { data: b } = await supabaseAdmin
      .from("blocked_emails").select("email").eq("email", email).maybeSingle();
    if (!b) return { blocked: false };
    await supabaseAdmin.from("household_members").delete().eq("user_id", context.userId);
    await supabaseAdmin.auth.admin.deleteUser(context.userId);
    return { blocked: true };
  });
