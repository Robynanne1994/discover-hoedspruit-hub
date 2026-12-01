import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useBlockedUsers } from "@/hooks/useBlockedUsers";
import { visibleNotifications } from "@/lib/notificationVisibility";

export const NOTIFICATIONS_READ_EVENT = "hh:notifications-read";
export const announceNotificationsRead = () => window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));

export const useUnreadNotifications = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<{ kind: string; link: string | null }[]>([]);
  // A notification the viewer is not allowed to see must not sit in the badge
  // count either, or they tap through to a list that is one shorter than the
  // number promised. Blocking clears these server-side; this covers the rows
  // that predate that rule.
  const { data: blocks } = useBlockedUsers();

  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      return;
    }
    const { data } = await supabase
      .from("business_notifications")
      .select("kind,link,is_read")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(200);
    // Count only within the same newest 200 the notifications page lists, so
    // the badge never counts alerts the user cannot see or read there.
    const unread = ((data ?? []) as unknown as { kind: string; link: string | null; is_read: boolean }[]).filter((r) => !r.is_read);
    setRows(unread);
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return;
    // Live table updates are not switched on for notifications, so the badge
    // also refreshes whenever the app marks alerts read, and on return to the app.
    const onRead = () => load();
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener(NOTIFICATIONS_READ_EVENT, onRead);
    document.addEventListener("visibilitychange", onVisible);
    const ch = supabase
      .channel("unread-notif-count")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "business_notifications", filter: `user_id=eq.${user.id}` },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
      window.removeEventListener(NOTIFICATIONS_READ_EVENT, onRead);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user, load]);

  return visibleNotifications(rows, blocks).length;
};
