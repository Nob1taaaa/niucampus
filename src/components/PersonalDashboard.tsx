import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CalendarDays, Flame, MapPin, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";

interface Stats {
  pendingClaims: number;
  upcomingEvents: number;
  unreadNotifications: number;
  streak: number;
}

interface Props {
  user: User;
}

const STREAK_KEY = "niu_streak_v1";

function computeStreak(): number {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (!raw) {
      localStorage.setItem(STREAK_KEY, JSON.stringify({ last: today, count: 1 }));
      return 1;
    }
    const { last, count } = JSON.parse(raw);
    if (last === today) return count;
    const next = last === yesterday ? count + 1 : 1;
    localStorage.setItem(STREAK_KEY, JSON.stringify({ last: today, count: next }));
    return next;
  } catch {
    return 1;
  }
}

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return { text: "Good morning" };
  if (h < 17) return { text: "Good afternoon" };
  if (h < 21) return { text: "Good evening" };
  return { text: "Working late" };
};

const PersonalDashboard = ({ user }: Props) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    pendingClaims: 0,
    upcomingEvents: 0,
    unreadNotifications: 0,
    streak: 1,
  });
  const [name, setName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const streak = computeStreak();

      try {
        const [profileRes, postsRes, eventsRes, notifRes] = await Promise.all([
          supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
          supabase.from("lost_found_posts").select("id").eq("user_id", user.id),
          supabase
            .from("event_attendees")
            .select("event_id, events!inner(event_date)")
            .eq("user_id", user.id)
            .gte("events.event_date", new Date().toISOString()),
          supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id)
            .eq("is_read", false),
        ]);

        let pendingClaims = 0;
        const postIds = (postsRes.data ?? []).map((p) => p.id);
        if (postIds.length > 0) {
          const { count } = await supabase
            .from("lost_found_claims")
            .select("id", { count: "exact", head: true })
            .in("post_id", postIds)
            .eq("status", "pending");
          pendingClaims = count ?? 0;
        }

        if (!mounted) return;
        const fullName = profileRes.data?.full_name?.trim() || user.email?.split("@")[0] || "there";
        setName(fullName.split(" ")[0]);
        setStats({
          pendingClaims,
          upcomingEvents: eventsRes.data?.length ?? 0,
          unreadNotifications: notifRes.count ?? 0,
          streak,
        });
      } catch (err) {
        console.error("Dashboard load failed:", err);
        if (mounted) {
          const fallback = user.email?.split("@")[0] || "there";
          setName(fallback.split(" ")[0]);
          setStats((s) => ({ ...s, streak }));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();

    // Refresh when user returns to the tab
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);

    // Live notifications updates
    const channel = supabase
      .channel(`dashboard-notif-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => load()
      )
      .subscribe();

    return () => {
      mounted = false;
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [user.id, user.email]);

  const g = greeting();

  const cards = [
    { label:"Pending claims", value:stats.pendingClaims, icon:MapPin, path:"/lost-found" },
    { label:"Upcoming events", value:stats.upcomingEvents, icon:CalendarDays, path:"/events" },
    { label:"Day streak", value:stats.streak, icon:Flame, path:"/planner" },
    { label:"Unread alerts", value:stats.unreadNotifications, icon:Bell, path:"" },
  ];

  return <section className="mb-6">
    <h2 className="break-words rounded-2xl bg-amber-300 p-6 text-3xl font-extrabold text-black">{g.text}, {loading ? "…" : name}</h2>
    <div className="mt-3 grid grid-cols-2 gap-2">
      {cards.map(({label,value,icon:Icon,path}) => <button key={label}
        onClick={() => path ? navigate(path) : window.dispatchEvent(new Event("open-notifications"))}
        className="rounded-2xl border p-4 text-left hover:border-primary">
        <span className="flex items-center gap-2 text-2xl font-bold"><Icon className="size-5 text-primary"/>{loading ? "…" : value}<ArrowUpRight className="ml-auto size-4"/></span>
        <span className="text-sm">{label}</span>
      </button>)}
    </div>
  </section>;
};

export default PersonalDashboard;
