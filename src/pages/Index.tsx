import Art from "@/components/Art";
import { useState, useEffect } from "react";
import { Search, ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import ReunionFeed from "@/components/lost-found/ReunionFeed";
import FeedbackButton from "@/components/FeedbackButton";


type Tile = { title: string; desc: string; to: string };


const groups: { title: string; subtitle: string; tiles: Tile[] }[] = [
  {
    title: "Live on campus",
    subtitle: "Meet people, right now",
    tiles: [
      { title: "Campus Radar", desc: "Hangout pings nearby", to: "/campus?tab=radar" },
      { title: "Food Buddy", desc: "Never eat alone", to: "/campus?tab=food" },
      { title: "Ride Share", desc: "Split autos & cabs", to: "/campus?tab=ride" },
      { title: "Borrow SOS", desc: "Charger? Lab coat? Ask", to: "/campus?tab=borrow" },
    ],
  },
  {
    title: "Earn & create",
    subtitle: "Turn skills into money",
    tiles: [
      { title: "Micro-Gigs", desc: "Offer or hire skills", to: "/campus?tab=gig" },
      { title: "Creator Hub", desc: "Find collab partners", to: "/campus?tab=creator" },
      { title: "NIU Bazaar", desc: "Buy, sell, give away", to: "/marketplace" },
      { title: "Lost & Found", desc: "AI matches your item", to: "/lost-found" },
    ],
  },
  {
    title: "Study smarter",
    subtitle: "Notes, plans and an AI that knows NIU",
    tiles: [
      { title: "Study Materials", desc: "Notes, PDFs, PYQs", to: "/materials" },
      { title: "Study circles", desc: "Join a group or start your own", to: "/study-groups" },
      { title: "Study Planner", desc: "AI plans your week", to: "/planner" },
      { title: "Campus AI", desc: "Ask anything", to: "/qa" },
      { title: "Events", desc: "Fests & workshops", to: "/events" },
    ],
  },
  {
    title: "Just for fun",
    subtitle: "Your daily dose of campus",
    tiles: [
      { title: "Secret Crush", desc: "Revealed only if mutual", to: "/crush" },
      { title: "Daily Trivia", desc: "Play, streak, win", to: "/trivia" },
    ],
  },
];

const TileCard = ({ t }: { t: Tile }) => (
  <Link to={t.to} className="flex items-center justify-between gap-3 border-b border-border/60 py-4 hover:text-primary">
    <Art name={t.to.split("=").pop()!.replace("/", "")} className="w-14" />
    <span className="flex-1">
      <span className="block font-semibold">{t.title}</span>
      <span className="block text-sm text-muted-foreground">{t.desc}</span>
    </span>
    <ChevronRight aria-hidden className="size-4 shrink-0" />
  </Link>
);

const Index = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = groups.flatMap(g => g.tiles).filter(t => (t.title + " " + t.desc + " " + t.to).toLowerCase().includes(term));
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-3 sm:px-6">
      <label className="mb-4 flex items-center gap-3 rounded-2xl bg-muted px-4 focus-within:ring-2 focus-within:ring-primary">
        <Search className="size-5" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search campus features" aria-label="Search campus features" className="h-12 w-full bg-transparent outline-none" />
      </label>
      {term ? <section>
        <h1 className="text-2xl">Search results</h1>
        {matches.map(t => <TileCard key={t.to} t={t} />)}
        {!matches.length && <p role="status" className="mt-5">No matches. Try “ride” or “notes”.</p>}
      </section> : <>
        <Link to="/campus?tab=food" className="flex items-center justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-amber-100 to-yellow-400 p-4 text-black sm:px-10">
          <div>
            <h1 className="text-[clamp(1.5rem,7vw,3.8rem)] leading-[1.01] tracking-[-.055em]">Lunch tastes<br/>better<br/>together.</h1>
            <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-3 text-sm font-bold shadow-md">Find a table <ChevronRight className="size-4"/></span>
          </div>
          <Art name="food" className="w-[45%] max-w-72 !mix-blend-multiply" />
        </Link>
        <h2 className="mb-3 mt-5 text-2xl font-extrabold">Explore</h2>
        <nav aria-label="Explore" className="mb-7 grid grid-cols-4 gap-2">
          {[["Rides","ride","/campus?tab=ride"],["Events","events","/events"],["Bazaar","marketplace","/marketplace"],["Study","materials","/materials"]].map(([title,name,to]) =>
            <Link key={to} to={to} className="flex flex-col items-center rounded-2xl border bg-card py-2 text-sm font-bold hover:border-primary">
              <Art name={name} className="w-3/4 max-w-24"/>{title}
            </Link>)}
        </nav>
        {/* Grouped features */}
        {groups.map((g) => (
          <section key={g.title} className="mb-7">
            <div className="mb-3 flex items-end justify-between px-1">
              <div>
                <h2 className="tracking-tight text-xl font-bold sm:text-2xl">{g.title}</h2>
                <p className="text-xs text-muted-foreground">{g.subtitle}</p>
              </div>
            </div>
            <div className="grid gap-x-8 sm:grid-cols-2">
              {g.tiles.map((t) => <TileCard key={t.title} t={t} />)}
            </div>
          </section>
        ))}



        <ReunionFeed />

        {!user && (
          <section className="relative mt-8 overflow-hidden rounded-3xl border border-border/50 bg-gradient-to-br from-card/90 to-primary/5 p-8 text-center backdrop-blur-xl">
            <p className="text-lg font-bold">Ready to get started?</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Sign in with your NIU account to post, chat and join in.</p>
            <Button className="mt-5 h-11 rounded-2xl px-8 font-semibold" onClick={() => navigate("/auth")}>Sign In</Button>
          </section>
        )}

        <div className="mt-8 flex items-center justify-center gap-2">
          <span className="text-xs italic text-muted-foreground">Got an idea?</span>
          <FeedbackButton variant="footer" />
        </div>
      </>}
    </main>
  );
};

export default Index;
