import { Activity, Spotlight } from "@/components/Discover";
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
      { title: "Secret Crush", desc: "Friendship, study buddies & mutual crushes", to: "/crush" },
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

  const [section, setSection] = useState(0);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = groups.flatMap(g => g.tiles).filter(t => (t.title + " " + t.desc + " " + t.to).toLowerCase().includes(term));
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-3 sm:px-6">
      <label className="mb-4 flex items-center gap-3 rounded-2xl bg-muted px-4 focus-within:ring-2 focus-within:ring-primary">
        <Search className="size-5" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search campus" aria-label="Search campus" className="h-12 w-full bg-transparent outline-none" />
      </label>
      {term ? <section>
        <h1 className="text-2xl">Search results</h1>
        {matches.map(t => <TileCard key={t.to} t={t} />)}
        {user && <Activity key={user.id} userId={user.id} term={term}/>}
        {!matches.length && <p role="status" className="mt-5">No matching shortcuts. Try “ride” or “notes”.</p>}
      </section> : <>
        <Spotlight name={user?.user_metadata?.full_name}/>
        <Link to="/crush" data-section="crush" className="section-link connect-link mb-5 flex items-center gap-3 rounded-2xl px-4 py-2">
          <Art name="crush" className="w-12"/>
          <span className="flex-1"><strong className="block">Friends &amp; Secret Crush</strong><span className="text-sm">Meet friends or find a study buddy</span></span>
          <span aria-hidden="true" className="text-xl">→</span>
        </Link>
        {user && <Activity key={user.id} userId={user.id} term=""/>}
        <section className="mb-8">
          <h2 className="mb-2 text-2xl">Explore NIU</h2>
          <div className="choices">
            {["Social","Work & trade","Study","Fun"].map((label,i)=>
              <button key={label} aria-pressed={section===i} onClick={()=>setSection(i)}>{label}</button>)}
          </div>
          <div key={section} className="arrive grid gap-x-8 sm:grid-cols-2">
            {groups[section].tiles.map(t=><TileCard key={t.to} t={t}/>)}
          </div>
        </section>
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
