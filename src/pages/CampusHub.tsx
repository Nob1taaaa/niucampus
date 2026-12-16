import StickerPicker from "@/components/StickerPicker";
import { postSticker } from "@/lib/stickers";
import { campusInput, campusLabel, campusTime, timedMatches } from "@/lib/matching";
import Art from "@/components/Art";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import confetti from "@/lib/celebrate";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "sonner";
import { Loader2, MapPin, Clock, Plus, Search, Check, X, ArrowRight, Users, Sparkles, Shield, MessageCircle } from "lucide-react";
import CampusChat from "@/components/CampusChat";

const db = supabase as any;
type Kind = "radar" | "food" | "borrow" | "gig" | "creator" | "ride";

const MODES: Record<Kind, { emoji: string; label: string; tag: string; cta: string; hours: number | null; text: string; bg: string; soft: string; border: string; ring: string }> = {
  radar:   { emoji: "📡", label: "Radar",      tag: "Hang out right now",   cta: "I'm in",       hours: 2,    text: "text-mode-radar",   bg: "bg-mode-radar",   soft: "bg-mode-radar/10",   border: "border-mode-radar/40",   ring: "ring-mode-radar" },
  food:    { emoji: "🍜", label: "Food Buddy", tag: "Never eat alone",       cta: "Join table",   hours: 2,    text: "text-mode-food",    bg: "bg-mode-food",    soft: "bg-mode-food/10",    border: "border-mode-food/40",    ring: "ring-mode-food" },
  borrow:  { emoji: "🆘", label: "Borrow SOS", tag: "Need it in 15 mins",    cta: "I have it",    hours: 6,    text: "text-mode-borrow",  bg: "bg-mode-borrow",  soft: "bg-mode-borrow/10",  border: "border-mode-borrow/40",  ring: "ring-mode-borrow" },
  gig:     { emoji: "💸", label: "Gigs",       tag: "Earn from your skills", cta: "I'm interested", hours: null, text: "text-mode-gig",     bg: "bg-mode-gig",     soft: "bg-mode-gig/10",     border: "border-mode-gig/40",     ring: "ring-mode-gig" },
  creator: { emoji: "🎬", label: "Creators",   tag: "Find your collab",      cta: "Let's collab", hours: null, text: "text-mode-creator", bg: "bg-mode-creator", soft: "bg-mode-creator/10", border: "border-mode-creator/40", ring: "ring-mode-creator" },
  ride:    { emoji: "🛺", label: "Ride Share", tag: "Split autos & cabs",    cta: "Book seat",    hours: 12,   text: "text-mode-ride",    bg: "bg-mode-ride",    soft: "bg-mode-ride/10",    border: "border-mode-ride/40",    ring: "ring-mode-ride" },
};
const KINDS = Object.keys(MODES) as Kind[];
const isKind = (t: string): t is Kind => (KINDS as string[]).includes(t);

// Each mode gets its own identity: headline, flow, and safety note
const MODE_INFO: Record<Kind, { title: string; accent: string; steps: [string, string][]; tip: string; stat: string }> = {
  radar:   { title: "Who's free", accent: "right now?", stat: "pings nearby", tip: "Meet in public spots like the canteen, library or main lawn.",
             steps: [["📍", "Drop a ping with your spot"], ["👋", "Others tap “I'm in”"], ["☕", "Meet up within 2 hours"]] },
  food:    { title: "Never eat", accent: "alone again.", stat: "open tables", tip: "Pick a canteen or café on campus — split the bill fairly.",
             steps: [["🍽️", "Pick a spot & time"], ["🪑", "Set how many seats"], ["😋", "Share a table, make a friend"]] },
  borrow:  { title: "Need it", accent: "in 15 minutes?", stat: "open requests", tip: "Return items on time — your reputation travels fast.",
             steps: [["🆘", "Say what you need"], ["⚡", "Set urgency & reward"], ["🤝", "Someone nearby lends it"]] },
  gig:     { title: "Turn skills", accent: "into ₹ money.", stat: "gigs posted", tip: "Agree price and scope in chat before starting any work.",
             steps: [["💼", "Offer or hire a skill"], ["💬", "Chat & agree a price"], ["💸", "Deliver and get paid"]] },
  creator: { title: "Find your", accent: "collab partner.", stat: "creators looking", tip: "Credit each other on every post you make together.",
             steps: [["🎬", "Post the role you need"], ["📱", "Share platform & handle"], ["🚀", "Shoot, post, grow together"]] },
  ride:    { title: "Split the", accent: "auto & cab fare.", stat: "rides leaving", tip: "Share ride details with a friend before you leave.",
             steps: [["🗺️", "Set from, to and time"], ["💺", "Choose seats & fare"], ["🛺", "Pay just your share"]] },
};

// ---------- Mode-specific helpers ----------
const URG = ["Right now", "Within 1 hour", "Today"];
const urgRank = (p: any) => { const i = URG.indexOf(p.payload?.urgency); return i < 0 ? 9 : i; };
const perHead = (p: any) => p.payload?.fare ? Number(p.payload.fare) / ((p.payload.seats || 1) + 1) : 9e9;
const subKey = (p: any): string => {
  const pl = p.payload || {};
  switch (p.kind) {
    case "radar": case "food": case "borrow": return p.location || "";
    case "ride": return pl.to || "";
    case "gig": return pl.mode === "hire" ? "hire" : "offer";
    case "creator": return pl.platform || "";
    default: return "";
  }
};

const Seg = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button onClick={onClick} className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${on ? "bg-foreground text-background" : "bg-background/70 border border-border/50"}`}>{children}</button>
);
const Panel = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className="rounded-3xl border border-border/50 bg-card/70 p-4 backdrop-blur-xl">
    <div className="mb-3 flex items-baseline justify-between gap-2"><p className="font-serif text-lg font-bold">{title}</p>{hint && <p className="text-[0.7rem] text-muted-foreground">{hint}</p>}</div>
    {children}
  </div>
);

type Quick = (patch: Partial<ReturnType<typeof emptyDraft>>) => void;
const ModeTools = ({ k, posts, sub, setSub, sort, setSort, quick }: { k: Kind; posts: any[]; sub: string; setSub: (s: string) => void; sort: string; setSort: (s: string) => void; quick: Quick }) => {
  const m = MODES[k];
  const tally = (keys: string[]) => keys.map((x) => [x, posts.filter((p) => subKey(p) === x).length] as const);
  const toggle = (x: string) => setSub(sub === x ? "" : x);
  if (k === "radar") return (
    <section className="mt-4 grid gap-3 md:grid-cols-2">
      <Panel title="📍 Spot board" hint="Tap a spot to see who's there">
        <div className="grid grid-cols-2 gap-2">
          {tally(SPOTS).map(([s, n]) => (
            <button key={s} onClick={() => toggle(s)} className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left text-xs font-semibold transition ${sub === s ? `${m.bg} text-primary-foreground border-transparent` : `${m.soft} ${m.border}`}`}>
              <span className="truncate">{s}</span>
              <span className="flex items-center gap-1">{n > 0 && <span className={`h-2 w-2 animate-pulse rounded-full ${sub === s ? "bg-background" : m.bg}`} />}{n}</span>
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="⚡ One-tap hangout" hint="Goes live for 2 hours">
        <div className="grid grid-cols-2 gap-2">
          {PICKS.radar.map((x) => <button key={x} onClick={() => quick({ pick: x, when: "Right now" })} className="rounded-2xl border border-border/50 bg-background/70 px-3 py-2.5 text-left text-sm font-medium active:scale-95">{x}</button>)}
        </div>
      </Panel>
    </section>
  );

  if (k === "borrow") return (
    <section className="mt-4 grid gap-3 md:grid-cols-[1fr_1.2fr]">
      <Panel title="🚨 Urgency meter">
        <div className="grid grid-cols-3 gap-2 text-center">
          {URG.map((u, i) => {
            const n = posts.filter((p) => p.payload?.urgency === u).length;
            return <div key={u} className={`rounded-2xl p-3 ${i === 0 ? "bg-destructive/10 text-destructive" : "bg-background/70 border border-border/50"}`}><p className="font-serif text-2xl font-bold">{n}</p><p className="text-[0.65rem] font-semibold">{u}</p></div>;
          })}
        </div>
        <div className="mt-3 flex gap-2"><Seg on={sort === "new"} onClick={() => setSort("new")}>Newest</Seg><Seg on={sort === "urgent"} onClick={() => setSort("urgent")}>🔥 Most urgent first</Seg></div>
      </Panel>
      <Panel title="🆘 Need it fast?" hint="Tap the item — we'll post the SOS">
        <div className="grid grid-cols-4 gap-2">
          {PICKS.borrow.map((x) => { const [e, ...r] = x.split(" "); return (
            <button key={x} onClick={() => quick({ pick: x, urgency: "Right now" })} className="flex flex-col items-center gap-1 rounded-2xl border border-border/50 bg-background/70 p-2 active:scale-95"><span className="text-2xl">{e}</span><span className="text-[0.62rem] font-semibold leading-tight">{r.join(" ")}</span></button>
          ); })}
        </div>
      </Panel>
    </section>
  );

  if (k === "gig") {
    const offers = posts.filter((p) => p.payload?.mode !== "hire"); const hires = posts.length - offers.length;
    const priced = offers.map((p) => Number(p.payload?.price)).filter((x) => x > 0);
    const avg = priced.length ? Math.round(priced.reduce((a, b) => a + b, 0) / priced.length) : null;
    return (
      <section className="mt-4 grid gap-3 md:grid-cols-2">
        <Panel title="💼 Gig market">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-background/70 border border-border/50 p-3"><p className="font-serif text-2xl font-bold">{offers.length}</p><p className="text-[0.65rem]">offering</p></div>
            <div className="rounded-2xl bg-background/70 border border-border/50 p-3"><p className="font-serif text-2xl font-bold">{hires}</p><p className="text-[0.65rem]">hiring</p></div>
            <div className={`rounded-2xl ${m.soft} p-3`}><p className={`font-serif text-2xl font-bold ${m.text}`}>{avg ? `₹${avg}` : "—"}</p><p className="text-[0.65rem]">avg price</p></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Seg on={sub === ""} onClick={() => setSub("")}>All</Seg><Seg on={sub === "offer"} onClick={() => setSub("offer")}>🙋 Offering</Seg><Seg on={sub === "hire"} onClick={() => setSub("hire")}>🔎 Hiring</Seg>
            <Seg on={sort === "price"} onClick={() => setSort(sort === "price" ? "new" : "price")}>₹ Cheapest first</Seg>
          </div>
        </Panel>
        <Panel title="💸 What can you earn from?" hint="Tap a skill to offer it">
          <div className="grid grid-cols-2 gap-2">
            {PICKS.gigCat.map((x) => <button key={x} onClick={() => quick({ pick: x, mode: "offer" })} className="rounded-2xl border border-border/50 bg-background/70 px-3 py-2 text-left text-sm font-medium active:scale-95">{x}</button>)}
          </div>
        </Panel>
      </section>
    );
  }

  if (k === "creator") {
    const plats = ["Instagram", "YouTube", "Snapchat", "LinkedIn"];
    return (
      <section className="mt-4 grid gap-3 md:grid-cols-2">
        <Panel title="📱 Browse by platform">
          <div className="grid grid-cols-2 gap-2">
            {tally(plats).map(([pf, n]) => (
              <button key={pf} onClick={() => toggle(pf)} className={`rounded-2xl border p-3 text-left transition ${sub === pf ? `${m.bg} text-primary-foreground border-transparent` : `${m.soft} ${m.border}`}`}>
                <p className="text-sm font-bold">{pf}</p><p className="text-[0.65rem] opacity-80">{n} looking</p>
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="🎬 I need a…" hint="Post the role in one tap">
          <div className="flex flex-wrap gap-2">
            {PICKS.creatorNeed.map((x) => <button key={x} onClick={() => quick({ pick: x })} className="rounded-full border border-border/50 bg-background/70 px-3 py-1.5 text-xs font-semibold active:scale-95">{x}</button>)}
          </div>
          <p className="mt-3 text-[0.7rem] text-muted-foreground">💡 Paid fest coverage pays ₹2,000–₹8,000 — team up to pitch clubs together.</p>
        </Panel>
      </section>
    );
  }

  return null;
};

const ModeHero = ({ k, count, onPost, onBack }: { k: Kind; count: number; onPost: () => void; onBack: () => void }) => {
  const m = MODES[k]; const info = MODE_INFO[k];
  return (
    <section>
      <button onClick={onBack} className="mb-3 text-sm font-semibold text-muted-foreground">← All campus activities</button>
      <div className="section-cover flex items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl sm:text-5xl">{m.label}</h1>
          <p className="my-2 text-sm text-muted-foreground">{m.tag} · {count} {info.stat}</p>
          <Button onClick={onPost}><Plus />Post in {m.label}</Button>
        </div>
        <Art name={k === "food" ? "meal" : k} className="w-[35%] max-w-48"/>
      </div>
      <p className="mt-3 rounded-xl bg-muted p-3 text-sm">{info.tip}</p>
    </section>
  );
};

const SPOTS = ["Main Canteen", "Nescafe", "Amul Parlour", "Hostel Mess", "Maggi Point", "Library", "Main Ground"];
const PLACES = ["NIU Campus", "Pari Chowk", "KP-II Metro", "Alpha 1", "Boys Hostel", "Girls Hostel", "Delhi", "Noida Sec 18"];
const PICKS = {
  radar: ["🏏 Cricket", "🎮 Gaming", "☕ Chai break", "📚 Group study", "🎸 Jam session", "🚶 Evening walk", "🏸 Badminton", "🎬 Movie plan"],
  borrow: ["🔌 Charger", "🥼 Lab coat", "🧮 Calculator", "📐 Drafter", "☂️ Umbrella", "👔 Iron", "🎧 Earphones", "💊 Medicine"],
  gigCat: ["🎨 Design", "💻 Coding", "🎥 Video edit", "📝 Notes", "👩‍🏫 Tutoring", "📸 Photography", "✍️ Assignment help", "🎤 Anchoring"],
  creatorNeed: ["Reel partner", "Video editor", "Photographer", "Model", "Scriptwriter", "Voiceover"],
};
const BAD = /\b(f+u+c+k+\w*|bc|mc|bsdk|chutiya|madarchod|bhenchod|randi|gandu|sex|nude)\b/i;

const ago = (d: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};
const left = (p: any) => {
  if (!p.expires_at) return null;
  const total = new Date(p.expires_at).getTime() - new Date(p.created_at).getTime();
  const rem = new Date(p.expires_at).getTime() - Date.now();
  const mins = Math.max(0, Math.round(rem / 60000));
  return { pct: Math.max(0, Math.min(100, (rem / total) * 100)), label: mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m left` : `${mins}m left` };
};
const initials = (n: string) => n.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();

const Chip = ({ on, onClick, children, k }: { on: boolean; onClick: () => void; children: React.ReactNode; k: Kind }) => (
  <button type="button" aria-pressed={on} onClick={onClick}
    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${on ? `${MODES[k].bg} text-primary-foreground border-transparent shadow-sm` : "bg-background/70 border-border/60 hover:border-foreground/30"}`}>
    {children}
  </button>
);

const emptyDraft = () => ({ sticker:"", starts: campusInput(Date.now()+30*60000), pick: "", spot: "", when: "Right now", who: "Anyone", size: 2, from: "NIU Campus", to: "Pari Chowk", seats: 3, fare: "", price: "", mode: "offer", platform: "Instagram", handle: "", reward: "", urgency: "Right now", note: "", title: "" });

const CampusHub = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Kind | "all" | "mine") || "all";
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [responses, setResponses] = useState<any[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const tabsRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const row=tabsRef.current;
    const active=row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(row && active) row.scrollLeft+=active.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-active.offsetWidth)/2;
  },[tab,userId]);
  const focused = params.get("post");
  const [origin,setOrigin] = useState("");
  const [destination,setDestination] = useState("");
  const [target,setTarget] = useState("");
  const [onlyOpen,setOnlyOpen] = useState(true);
  const [loadFailed,setLoadFailed] = useState(false);
  const [q, setQ] = useState("");
  const [sub, setSub] = useState<string>(""); // mode-specific filter (spot, route, platform…)
  const [sort, setSort] = useState<string>("new");
  useEffect(() => { setSub(""); setSort("new"); setQ(""); setOnlyOpen(true); setTarget(""); }, [tab]);
  const [open, setOpen] = useState(false);
  const [composeKind, setComposeKind] = useState<Kind>("radar");
  const [d, setD] = useState(emptyDraft());
  const [chat, setChat] = useState<{ post: any; responderId: string; otherName: string } | null>(null);
  const set = (patch: Partial<ReturnType<typeof emptyDraft>>) => setD((x) => ({ ...x, ...patch }));

  useEffect(() => { supabase.auth.getUser().then(({ data }) => { setUserId(data.user?.id ?? null); setAuthReady(true); }); }, []);

  const load = async () => {
    const { data, error } = await db.from("campus_posts").select("*").neq("status", "closed").or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).order("created_at", { ascending: false }).limit(150);
    const live = (data || []).filter((p: any) => !p.expires_at || new Date(p.expires_at) > new Date());
    const ids = live.map((p: any) => p.id);
    const r = ids.length ? await db.from("campus_post_responses").select("*").in("post_id", ids) : { data: [] };
    const uids = [...new Set([...live.map((p: any) => p.user_id), ...(r.data || []).map((x: any) => x.user_id)])] as string[];
    const pr = uids.length ? await supabase.from("profiles").select("id, full_name").in("id", uids) : { data: [] as any[] };
    setLoadFailed(Boolean(error || r.error));
    setPosts(live); setResponses(r.data || []);
    setNames(Object.fromEntries((pr.data || []).map((p: any) => [p.id, p.full_name || "NIU student"])));
    setLoading(false);
  };
  useEffect(() => {
    if (!userId) { if (authReady) setLoading(false); return; }
    load();
    const timer = setInterval(()=>setPosts(prev=>prev.filter(p=>!p.expires_at || Date.parse(p.expires_at)>Date.now())),15000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    let t: ReturnType<typeof setTimeout> | undefined;
    const reload = () => { clearTimeout(t); t = setTimeout(load, 400); };
    const ch = supabase
      .channel("campus-hub-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "campus_posts" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "campus_post_responses" }, reload)
      .subscribe();
    return () => { clearInterval(timer); window.removeEventListener("focus", onFocus); clearTimeout(t); supabase.removeChannel(ch); };
  }, [userId, authReady]);

  const counts = useMemo(() => Object.fromEntries(KINDS.map((k) => [k, posts.filter((p) => p.kind === k).length])) as Record<Kind, number>, [posts]);

  const visible = useMemo(() => {
    let list = posts;
    if (tab === "mine") list = posts.filter((p) => p.user_id === userId || responses.some((r) => r.post_id === p.id && r.user_id === userId));
    else if (tab !== "all") list = posts.filter((p) => p.kind === tab);
    if (focused) return list.filter(p => p.id === focused);
    if (tab === "ride") list = list.filter(p => (!origin || p.payload?.from === origin) && (!destination || p.payload?.to === destination));
    if (onlyOpen && (tab === "ride" || tab === "food")) list = list.filter(p=>p.status === "open");
    if (sub && isKind(tab)) list = list.filter((p) => subKey(p) === sub);
    if (tab === "borrow" && sort === "urgent") list = [...list].sort((a, b) => urgRank(a) - urgRank(b));
    if (tab === "gig" && sort === "price") list = [...list].sort((a, b) => (Number(a.payload?.price) || 9e9) - (Number(b.payload?.price) || 9e9));
    if (tab === "ride" && sort === "cheap") list = [...list].sort((a, b) => perHead(a) - perHead(b));
    if (target && (tab==="ride" || tab==="food")) list=timedMatches(list,campusTime(target),Date.now());
    const s = q.trim().toLowerCase();
    if (s) list = list.filter((p) => `${p.title} ${p.body || ""} ${p.location || ""}`.toLowerCase().includes(s));
    return list;
  }, [posts, responses, tab, q, userId, sub, sort, origin, destination, onlyOpen, focused, target]);

  const openCompose = (k: Kind, patch: Partial<ReturnType<typeof emptyDraft>> = {}) => { setComposeKind(k); setD({ ...emptyDraft(),
    ...(k === "food" ? { spot: sub || SPOTS[0] } : {}),
    ...(k === "ride" ? {from: origin || (destination === PLACES[0] ? PLACES[1] : PLACES[0]), to:destination || (origin === PLACES[1] ? PLACES[0] : PLACES[1])} : {}),
    ...(target ? {starts:target}:{}), ...patch }); setOpen(true); };

  const build = () => {
    const k = composeKind;
    const p: any = d.sticker ? {sticker:d.sticker} : {};
    let title = d.title.trim(), location = "";
    if (k === "radar") { if (!d.pick && !title) return null; title ||= d.pick; location = d.spot; p.when = d.when; }
    if (k === "food") { if (!d.spot) return null; title ||= `Lunch at ${d.spot}`; location = d.spot; Object.assign(p, { when: d.when, who: d.who, size: d.size }); }
    if (k === "borrow") { if (!d.pick && !title) return null; title ||= `Need a ${d.pick.replace(/^\S+\s/, "")}`; location = d.spot; Object.assign(p, { urgency: d.urgency, reward: d.reward }); }
    if (k === "gig") { if (!d.pick && !title) return null; title ||= `${d.mode === "offer" ? "I can do" : "Looking for"} ${d.pick.replace(/^\S+\s/, "")}`; Object.assign(p, { mode: d.mode, category: d.pick, price: d.price }); }
    if (k === "creator") { if (!d.pick && !title) return null; title ||= `Need a ${d.pick.toLowerCase()}`; Object.assign(p, { platform: d.platform, handle: d.handle, need: d.pick }); }
    if (k === "ride") { if (d.from === d.to) return null; title ||= `${d.from} → ${d.to}`; location = d.from; Object.assign(p, { from: d.from, to: d.to, seats: d.seats, fare: d.fare, when: d.when }); }
    return { title, location, payload: p };
  };

  const submit = async () => {
    if (busy || !userId) return;
    const b = build();
    if (composeKind === "ride" && d.from === d.to) return toast.error("Choose a different destination");
    if (!b) return toast.error("Pick the options above first");
    if (BAD.test(`${b.title} ${d.note}`)) return toast.error("Keep it friendly — that wording isn't allowed");
    const timed = composeKind==="ride" || composeKind==="food";
    const start = campusTime(d.starts);
    if (timed) {
      if (!Number.isFinite(start) || start<=Date.now()) return toast.error("Choose a future time in India");
      Object.assign(b.payload,{startsAt:new Date(start).toISOString(),when:campusLabel(start)+" IST"});
    }
    setBusy(true);
    const hrs = MODES[composeKind].hours;
    const { error } = await db.from("campus_posts").insert({
      user_id: userId, kind: composeKind, title: b.title.slice(0, 120), body: d.note.trim().slice(0, 400) || null,
      location: b.location || null, payload: b.payload, expires_at: timed ? new Date(start).toISOString() : hrs ? new Date(Date.now() + hrs * 3600000).toISOString() : null,
    });
    setBusy(false);
    if (error) return toast.error("Couldn't post, try again");
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.8 } });
    toast.success("You're live on campus!");
    setOpen(false);
    setTarget("");setOrigin(""); setDestination(""); setSub(""); setQ("");
    setParams({ tab: composeKind });
    load();
  };

  const respond = async (postId: string) => {
    if (busy) return;
    setBusy(true);
    const {data:available,error:checkError}=await db.from("campus_posts").select("id,status,expires_at").eq("id",postId).eq("status","open");
    if(checkError || !available?.some((p:any)=>p.id===postId && p.status==="open" && (!p.expires_at || Date.parse(p.expires_at)>Date.now()))) {
      setBusy(false);
      toast.error("Could not verify availability. Refresh and try again.");
      await load();
      return;
    }
    const { error } = await db.from("campus_post_responses").insert({ post_id: postId, user_id: userId });
    setBusy(false);
    if (error) return toast.error(error.code === "23505" ? "Request already sent" : "Request failed. Please try again.");
    toast.success("Request sent — they'll see your name");
    load();
  };
  const withdraw = async (postId: string) => {
    if (busy) return;
    setBusy(true);
    const { error } = await db.from("campus_post_responses").delete().eq("post_id",postId).eq("user_id",userId);
    setBusy(false);
    if (error) return toast.error("Could not cancel. Please retry.");
    await load();
  };
  const accept = async (post: any, uid: string) => {
    if (busy || post.status !== "open") return;
    const acc = [...new Set([...(post.payload?.accepted || []), uid])];
    const seats = (post.kind === "ride" ? post.payload?.seats : post.kind === "food" ? post.payload?.size : 1) || 1;
    if (acc.length > seats) return toast.error("No places left");
    setBusy(true);
    const {data,error} = await db.from("campus_posts").update({
      payload:{...post.payload, accepted:acc}, status:acc.length === seats ? "claimed" : "open"
    }).eq("id",post.id).eq("status","open").or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).eq("payload",JSON.stringify(post.payload)).select("id");
    setBusy(false);
    if (error || !data?.length) toast.error("Could not confirm. Check availability and retry.");
    else toast.success("Confirmed with " + (names[uid] || "student"));
    await load();
  };
  const close = async (id: string) => {
    if (!window.confirm("Close this post to new requests?")) return;
    const {error} = await db.from("campus_posts").update({status:"closed"}).eq("id",id);
    if (error) return toast.error("Could not close. Please retry.");
    toast.success("Post closed");
    await load();
  };

  if (authReady && !userId) {
    return (
      <main className="mx-auto max-w-lg px-5 py-8 text-center">
        {isKind(tab) ? <>
          <Art name={tab === "food" ? "meal" : tab} className="mx-auto mb-4 w-44"/>
          <h1 className="text-4xl">{MODES[tab].label}</h1>
          <p className="my-3 text-muted-foreground">{MODES[tab].tag}</p>
          <ol className="mt-6 text-left">{MODE_INFO[tab].steps.map(([,step], i) =>
            <li key={step} className="flex items-center gap-4 border-b py-4 font-semibold">
              <span className="grid size-8 place-items-center rounded-full bg-muted">{i+1}</span>{step}
            </li>)}</ol>
        </> : <>
          <h1 className="text-4xl">Campus</h1>
          <div className="my-6 grid grid-cols-2 gap-3">{KINDS.map(k =>
            <button key={k} onClick={() => setParams({ tab:k })} className="rounded-2xl border p-3 font-bold">
              <Art name={k} className="mx-auto mb-2 w-20"/>{MODES[k].label}
            </button>)}</div>
        </>}
        <Button className="mt-6 w-full rounded-full" onClick={() => navigate(isKind(tab) ? "/auth?mode=" + tab : "/auth?mode=all")}>Sign in to join</Button>
        {isKind(tab) && <button className="mt-4 p-2 text-sm font-bold" onClick={() => setParams({tab:"all"})}>All campus activities</button>}
      </main>
    );
  }

  const Mode = MODES[composeKind];

  return (
    <div className="mx-auto max-w-5xl px-3 pb-24 pt-4 sm:px-4 md:px-6 md:pt-8">
      <div ref={tabsRef} className="choices mb-2">
        {(["all", "mine", ...KINDS] as const).map(k =>
          <button key={k} data-section={k} aria-pressed={tab===k} onClick={()=>setParams({tab:k})}>
            {k==="all"?"Campus":k==="mine"?"My activity":MODES[k].label}
          </button>)}
      </div>
      {focused ? <button className="py-3 font-bold text-primary" onClick={()=>setParams({tab})}>← Browse all posts</button> :
      tab==="ride" || tab==="food" ? <section key={tab} className="arrive">
        <div className="section-cover flex items-center justify-between">
          <div><h1 className="text-4xl">{tab==="ride"?"Ride share":"Food Buddy"}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{tab==="ride"?"Find someone going your way.":"Pick a spot and meet over a meal."}</p></div>
          <Art name={postSticker(tab,tab==="ride"?origin+" "+destination:"",sub)} className="w-[40%] max-w-48"/>
        </div>
        {tab==="ride" ? <div className="my-2 flex items-center gap-2 rounded-2xl border bg-card px-4 py-1">
          <div className="min-w-0 flex-1">
            {["Pickup","Destination"].map((label,i)=><label key={label} className="block py-1 first:border-b">
              <span className="text-xs font-semibold text-muted-foreground">{label}</span>
              <select className="block w-full bg-card py-1 text-lg font-extrabold" value={i?destination:origin} onChange={e=>(i?setDestination:setOrigin)(e.target.value)}>
                <option value="">Anywhere</option>
                {PLACES.map(place=><option key={place} disabled={place===(i?origin:destination)}>{place}</option>)}
              </select>
            </label>)}
          </div>
          <button aria-label="Swap route" className="size-12 rounded-full bg-muted text-xl" onClick={()=>{setOrigin(destination);setDestination(origin)}}>⇅</button>
        </div> : <div className="choices">
          {["",...SPOTS].map(spot=><button key={spot} aria-pressed={spot===sub} onClick={()=>setSub(spot)}>{spot || "All tables"}</button>)}
        </div>}
        <details className="my-2 rounded-xl bg-muted px-3 text-sm" open={target ? true : undefined}>
          <summary className="cursor-pointer py-3 font-semibold">Match my time {target && "· within 30 min"}</summary>
          <label>Closest open {tab==="ride"?"rides":"tables"} first · India time
            <input className="block w-full min-w-0 rounded-xl p-2 bg-card" type="datetime-local" value={target} onChange={e=>setTarget(e.target.value)}/>
          </label>
          <p className="py-2">Only posts with an exact time qualify.</p>
          {target && <button className="pb-3 text-primary font-semibold" onClick={()=>setTarget("")}>Clear time</button>}
        </details>
        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" disabled={!!target} checked={!!target || onlyOpen} onChange={e=>setOnlyOpen(e.target.checked)} className="size-5 accent-primary"/>Open only</label>
          {tab==="ride" && !target && <select aria-label="Sort rides" className="bg-background py-2 text-sm" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest first</option><option value="cheap">Lowest split</option></select>}
          <Button onClick={()=>openCompose(tab)}><Plus/>{tab==="ride"?"Offer ride":"Start a table"}</Button>
        </div>
        <h2 className="mt-1 text-xl" aria-live="polite">{loading?"Searching…":loadFailed?"Check connection":visible.length+" "+(tab==="ride"?"ride":"table")+(visible.length===1?"":"s")}</h2>
      </section> : isKind(tab) ? <>
        <ModeHero k={tab} count={counts[tab]} onPost={()=>openCompose(tab)} onBack={()=>setParams({tab:"all"})}/>
        <ModeTools k={tab} posts={posts.filter(p=>p.kind===tab)} sub={sub} setSub={setSub} sort={sort} setSort={setSort} quick={patch=>openCompose(tab,patch)}/>
      </> : <>
        <h1 className="my-5 text-4xl">{tab==="mine"?"My activity":"Campus"}</h1>
        {tab==="all" && <div className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {KINDS.map(k=><button key={k} data-section={k} className="section-link rounded-2xl p-2 text-sm font-bold" onClick={()=>setParams({tab:k})}>
            <Art name={k} className="mx-auto w-16"/>{MODES[k].label}
          </button>)}
        </div>}
      </>}
      {!focused && tab!=="ride" && tab!=="food" && <Input aria-label="Search activity" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by place, topic or skill" className="mt-4 rounded-2xl"/>}

      {/* Feed */}
      <section className="mt-4 grid gap-3 sm:grid-cols-2">
        {loading ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-44 rounded-3xl bg-card/60 animate-pulse" />)
        : loadFailed ? <Button onClick={load}>Retry loading activity</Button>
        : visible.length === 0 ? (
          <div className="sm:col-span-2 rounded-2xl bg-muted p-6 text-center">
            <p className="font-bold">{focused?"This post is no longer available.":tab==="ride"?"No rides match this route.":tab==="food"?"No tables here yet.":tab==="mine"?"Your requests and posts will appear here.":"No matching posts."}</p>
            {!focused && <button className="mt-3 font-bold text-primary" onClick={()=>{setOrigin("");setDestination("");setOnlyOpen(false);setTarget("");setQ("");setSub("");if(tab==="mine")setParams({tab:"all"})}}>Show all</button>}
          </div>
        ) : visible.map((p) => {
          const m = MODES[p.kind as Kind];
          const resp = responses.filter((r) => r.post_id === p.id);
          const mine = p.user_id === userId;
          const myResp = resp.find((r) => r.user_id === userId);
          const accepted: string[] = p.payload?.accepted || [];
          const amAccepted = accepted.includes(userId!);
          const t = left(p);
          const pl = p.payload || {};
          const author = names[p.user_id] || "NIU student";
          return (
            <article data-section={p.kind} key={p.id} className={`relative overflow-hidden rounded-3xl border border-border/50 bg-card/80 backdrop-blur-xl p-4 sm:p-5 shadow-sm`}>
              <div className={`absolute inset-x-0 top-0 h-1 ${m.bg}`} />
              <div className="flex items-center gap-3">
                <Art name={postSticker(p.kind,p.title,p.location||"",pl.sticker)} className="w-12"/>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{mine ? "You" : author}</p>
                  <p className="text-[0.7rem] text-muted-foreground">{ago(p.created_at)}</p>
                </div>
                <span className={`rounded-full ${m.soft} ${m.text} px-2.5 py-1 text-[0.65rem] font-bold`}>{m.label}</span>
              </div>

              {p.kind === "ride" ? (
                <div className="mt-4 flex items-center gap-2">
                  <div className="flex-1 rounded-2xl bg-background/70 border border-border/50 p-2.5"><p className="text-[0.6rem] uppercase text-muted-foreground">From</p><p className="text-sm font-bold">{pl.from}</p></div>
                  <ArrowRight className={`h-5 w-5 shrink-0 ${m.text}`} />
                  <div className="flex-1 rounded-2xl bg-background/70 border border-border/50 p-2.5"><p className="text-[0.6rem] uppercase text-muted-foreground">To</p><p className="text-sm font-bold">{pl.to}</p></div>
                </div>
              ) : (
                <h3 className="mt-3 font-serif text-xl font-bold leading-snug">{p.title}</h3>
              )}
              {p.body && <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>}

              <div className="mt-3 flex flex-wrap gap-1.5 text-[0.7rem] font-medium">
                {p.location && p.kind !== "ride" && <span className="inline-flex items-center gap-1 rounded-full bg-background/80 border border-border/50 px-2.5 py-1"><MapPin className="h-3 w-3" />{p.location}</span>}
                {pl.when && <span className="rounded-full bg-background/80 border border-border/50 px-2.5 py-1">{pl.when}</span>}
                {pl.who && <span className="rounded-full bg-background/80 border border-border/50 px-2.5 py-1">👥 {pl.who}</span>}
                {pl.urgency && <span className="rounded-full bg-destructive/10 text-destructive px-2.5 py-1 font-bold">⚡ {pl.urgency}</span>}
                {pl.reward && <span className="rounded-full bg-background/80 border border-border/50 px-2.5 py-1">🎁 {pl.reward}</span>}
                {p.kind === "gig" && <span className={`rounded-full ${m.bg} text-primary-foreground px-2.5 py-1 font-bold`}>{pl.mode === "hire" ? "Hiring" : "Offering"}{pl.price ? ` · ₹${pl.price}` : ""}</span>}
                {p.kind === "creator" && <span className="rounded-full bg-background/80 border border-border/50 px-2.5 py-1">📱 {pl.platform}{pl.handle ? ` · ${pl.handle}` : ""}</span>}
                {p.kind === "ride" && <span className="rounded-full bg-background/80 border border-border/50 px-2.5 py-1">{Math.max(0, (pl.seats || 1) - accepted.length)} of {pl.seats} seats left</span>}
                {p.kind === "ride" && pl.fare && <span className={`rounded-full ${m.bg} text-primary-foreground px-2.5 py-1 font-bold`}>≈ ₹{Math.ceil(Number(pl.fare) / ((pl.seats || 1) + 1))} each if full</span>}
                {p.kind === "food" && <span className="rounded-full bg-background/80 border border-border/50 px-2.5 py-1">{accepted.length + 1}/{(pl.size || 1) + 1} at table</span>}
              </div>

              {t && (
                <div className="mt-3">
                  <div className="h-1.5 rounded-full bg-muted/50 overflow-hidden"><div className={`h-full ${m.bg} transition-all`} style={{ width: `${t.pct}%` }} /></div>
                  <p className="mt-1 text-[0.65rem] text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{t.label}</p>
                </div>
              )}

              {myResp && !amAccepted && <p className="mt-3 rounded-xl bg-muted p-3 text-sm font-semibold" role="status">{p.status==="claimed"?"Full · You were not confirmed":"Request sent · Waiting for the host"}</p>}
              {/* Actions */}
              {mine ? (
                <div className="mt-4 rounded-2xl bg-background/60 border border-border/50 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold flex items-center gap-1"><Users className="h-3.5 w-3.5" />{resp.length ? `${resp.length} request${resp.length > 1 ? "s" : ""}` : "Waiting for replies…"}</p>
                    <button onClick={() => close(p.id)} className="text-[0.7rem] font-semibold text-muted-foreground hover:text-destructive">Close post</button>
                  </div>
                  {resp.map((r) => (
                    <div key={r.id} className="mt-2 flex items-center justify-between">
                      <span className="text-sm">{names[r.user_id] || "NIU student"}</span>
                      {accepted.includes(r.user_id)
                        ? <Button size="sm" className="h-7 rounded-xl text-xs" onClick={() => setChat({ post: p, responderId: r.user_id, otherName: names[r.user_id] || "NIU student" })}><MessageCircle className="mr-1 h-3.5 w-3.5" />Chat</Button>
                        : <Button size="sm" variant="outline" className="h-7 rounded-xl text-xs" disabled={busy || p.status!=="open"} onClick={() => accept(p, r.user_id)}>Accept</Button>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div className="flex -space-x-2">
                    {resp.slice(0, 4).map((r) => <div key={r.id} className={`h-7 w-7 rounded-full border-2 border-card ${m.soft} ${m.text} grid place-items-center text-[0.6rem] font-bold`}>{initials(names[r.user_id] || "S")}</div>)}
                    {resp.length > 0 && <span className="pl-3 self-center text-[0.7rem] text-muted-foreground">{resp.length} requests</span>}
                  </div>
                  {amAccepted ? (
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-xl bg-primary/10 text-primary px-3 py-1.5 text-xs font-bold">Confirmed</span>
                      <Button size="sm" className="h-7 rounded-xl text-xs" onClick={() => setChat({ post: p, responderId: userId!, otherName: names[p.user_id] || "NIU student" })}><MessageCircle className="mr-1 h-3.5 w-3.5" />Chat</Button>
                    </div>
                  ) : myResp ? (
                    <Button size="sm" variant="secondary" className="rounded-xl" onClick={() => withdraw(p.id)}><X className="mr-1 h-3.5 w-3.5" />Cancel request</Button>
                  ) : p.status === "claimed" ? (
                    <span className="text-xs font-semibold text-muted-foreground">Full</span>
                  ) : (
                    <Button size="sm" disabled={busy} onClick={() => respond(p.id)} className="rounded-full px-5">{p.kind==="ride"?"Request seat":p.kind==="food"?"Request to join":m.cta}</Button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Shield className="h-3.5 w-3.5" />Meet in public spots · Verify identities before sharing a ride</p>

      {/* Floating create */}
      {!focused && tab!=="ride" && tab!=="food" && <button onClick={() => openCompose(tab !== "all" && tab !== "mine" ? tab : "radar")} aria-label="New ping"
        className="fixed bottom-24 right-5 md:bottom-8 z-30 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg grid place-items-center active:scale-90 transition">
        <Plus className="h-6 w-6" />
      </button>}

      {/* Composer */}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="max-h-[92dvh]">
          <div className="mx-auto w-full max-w-lg overflow-y-auto px-4 pb-6">
            <DrawerHeader className="px-0">
              <DrawerTitle className="font-serif text-2xl">{Mode.emoji} {Mode.label}</DrawerTitle>
              <p className="text-sm text-muted-foreground">{Mode.tag}{Mode.hours ? ` · disappears in ${Mode.hours}h` : ""}</p>
            </DrawerHeader>
            <div className="flex gap-1.5 overflow-x-auto pb-3 no-scrollbar">
              {KINDS.map((k) => <Chip key={k} k={k} on={composeKind === k} onClick={() => { setComposeKind(k); setD(emptyDraft()); }}>{MODES[k].emoji} {MODES[k].label}</Chip>)}
            </div>

            <div className="space-y-4">
              {composeKind === "radar" && (<>
                <Field label="What's the plan?">{PICKS.radar.map((x) => <Chip key={x} k="radar" on={d.pick === x} onClick={() => set({ pick: x })}>{x}</Chip>)}</Field>
                <Field label="Where?">{SPOTS.map((x) => <Chip key={x} k="radar" on={d.spot === x} onClick={() => set({ spot: x })}>{x}</Chip>)}</Field>
                <Field label="When?">{["Right now", "In 15 mins", "In 30 mins", "In 1 hour"].map((x) => <Chip key={x} k="radar" on={d.when === x} onClick={() => set({ when: x })}>{x}</Chip>)}</Field>
              </>)}
              {composeKind === "food" && (<>
                <Field label="Which spot?">{SPOTS.slice(0, 5).map((x) => <Chip key={x} k="food" on={d.spot === x} onClick={() => set({ spot: x })}>{x}</Chip>)}</Field>
                <Field label="When? · India time"><Input aria-label="Start time" type="datetime-local" value={d.starts} min={campusInput(Date.now()+60000)} onChange={e=>set({starts:e.target.value})}/><div className="choices">{[15,30,60].map(n=><button type="button" key={n} onClick={()=>set({starts:campusInput(Date.now()+n*60000)})}>In {n} min</button>)}</div></Field>
                <Field label="Who can join?">{["Anyone", "Girls only", "Boys only"].map((x) => <Chip key={x} k="food" on={d.who === x} onClick={() => set({ who: x })}>{x}</Chip>)}</Field>
                <Field label="Empty seats">{[1, 2, 3, 4].map((x) => <Chip key={x} k="food" on={d.size === x} onClick={() => set({ size: x })}>{x}</Chip>)}</Field>
              </>)}
              {composeKind === "borrow" && (<>
                <Field label="What do you need?">{PICKS.borrow.map((x) => <Chip key={x} k="borrow" on={d.pick === x} onClick={() => set({ pick: x })}>{x}</Chip>)}</Field>
                <Field label="How urgent?">{["Right now", "Within 1 hour", "Today"].map((x) => <Chip key={x} k="borrow" on={d.urgency === x} onClick={() => set({ urgency: x })}>{x}</Chip>)}</Field>
                <Field label="Where are you?">{SPOTS.map((x) => <Chip key={x} k="borrow" on={d.spot === x} onClick={() => set({ spot: x })}>{x}</Chip>)}</Field>
                <Input placeholder="Thank-you reward (e.g. a coffee ☕)" value={d.reward} onChange={(e) => set({ reward: e.target.value })} />
              </>)}
              {composeKind === "gig" && (<>
                <Field label="I want to…"><Chip k="gig" on={d.mode === "offer"} onClick={() => set({ mode: "offer" })}>💼 Offer a skill</Chip><Chip k="gig" on={d.mode === "hire"} onClick={() => set({ mode: "hire" })}>🔍 Hire someone</Chip></Field>
                <Field label="Category">{PICKS.gigCat.map((x) => <Chip key={x} k="gig" on={d.pick === x} onClick={() => set({ pick: x })}>{x}</Chip>)}</Field>
                <Input inputMode="numeric" placeholder={d.mode === "offer" ? "Your price (₹)" : "Budget (₹)"} value={d.price} onChange={(e) => set({ price: e.target.value.replace(/\D/g, "") })} />
              </>)}
              {composeKind === "creator" && (<>
                <Field label="Looking for">{PICKS.creatorNeed.map((x) => <Chip key={x} k="creator" on={d.pick === x} onClick={() => set({ pick: x })}>{x}</Chip>)}</Field>
                <Field label="Platform">{["Instagram", "YouTube", "LinkedIn", "Snapchat"].map((x) => <Chip key={x} k="creator" on={d.platform === x} onClick={() => set({ platform: x })}>{x}</Chip>)}</Field>
                <Input placeholder="Your handle (e.g. @harshit.shoots)" value={d.handle} onChange={(e) => set({ handle: e.target.value })} />
              </>)}
              {composeKind === "ride" && (<>
                <Field label="From">{PLACES.map((x) => <Chip key={x} k="ride" on={d.from === x} onClick={() => set({ from: x })}>{x}</Chip>)}</Field>
                <Field label="To">{PLACES.map((x) => <Chip key={x} k="ride" on={d.to === x} onClick={() => set({ to: x })}>{x}</Chip>)}</Field>
                <Field label="When? · India time"><Input aria-label="Start time" type="datetime-local" value={d.starts} min={campusInput(Date.now()+60000)} onChange={e=>set({starts:e.target.value})}/><div className="choices">{[15,30,60].map(n=><button type="button" key={n} onClick={()=>set({starts:campusInput(Date.now()+n*60000)})}>In {n} min</button>)}</div></Field>
                <Field label="Seats free">{[1, 2, 3, 4].map((x) => <Chip key={x} k="ride" on={d.seats === x} onClick={() => set({ seats: x })}>{x}</Chip>)}</Field>
                <Input inputMode="numeric" placeholder="Total fare (₹) — we'll split it" value={d.fare} onChange={(e) => set({ fare: e.target.value.replace(/\D/g, "") })} />
                {d.fare && <p className={`text-sm font-bold ${Mode.text}`}>≈ ₹{Math.ceil(Number(d.fare) / (d.seats + 1))} per person</p>}
              </>)}

              <StickerPicker label="Post sticker" value={d.sticker} onChange={sticker=>set({sticker})}
                automatic={postSticker(composeKind,d.title.trim()|| (composeKind==="ride"?d.from+" "+d.to:d.pick),d.spot)}/>
              <Textarea rows={2} maxLength={400} placeholder="Add a note (optional)" value={d.note} onChange={(e) => set({ note: e.target.value })} />
              <Button onClick={submit} disabled={busy} className={`w-full h-12 rounded-2xl text-base font-bold ${Mode.bg} text-primary-foreground hover:opacity-90`}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Publish {Mode.label}
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      {chat && userId && (
        <CampusChat key={chat.post.id+chat.responderId}
          open={!!chat}
          onOpenChange={(v) => { if (!v) setChat(null); }}
          postId={chat.post.id}
          postTitle={chat.post.title}
          posterId={chat.post.user_id}
          responderId={chat.responderId}
          meId={userId}
          otherName={chat.otherName}
        />
      )}
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p><div className="flex flex-wrap gap-1.5">{children}</div></div>
);

export default CampusHub;
