import { similarity } from "@/lib/matching";
import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ShoppingBag, Plus, Search, Package, MessageCircle, Megaphone, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import PageHeader from "@/components/PageHeader";
import PostItemDialog from "@/components/marketplace/PostItemDialog";
import { Heart } from "lucide-react";
import ListingCard from "@/components/marketplace/ListingCard";
import ListingDetail from "@/components/marketplace/ListingDetail";
import MyListings from "@/components/marketplace/MyListings";
import WantedBoard from "@/components/marketplace/WantedBoard";
import MarketplaceChat from "@/components/marketplace/MarketplaceChat";
import CategoryGrid from "@/components/marketplace/CategoryGrid";
import { Skeleton } from "@/components/ui/skeleton";

export interface Listing {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  price: number;
  is_free: boolean;
  is_urgent: boolean;
  is_sold: boolean;
  category: string;
  created_at: string;
  images: { id: string; image_url: string; position: number }[];
  seller?: { full_name: string | null; avatar_url: string | null };
}

const CATEGORIES = [
  { id: "books", label: "📚 Books", emoji: "📚" },
  { id: "electronics", label: "💻 Electronics", emoji: "💻" },
  { id: "room", label: "🛏️ Room Items", emoji: "🛏️" },
  { id: "clothes", label: "👕 Clothes", emoji: "👕" },
  { id: "sports", label: "⚽ Sports", emoji: "⚽" },
  { id: "free", label: "🎁 Free Items", emoji: "🎁" },
  { id: "other", label: "📦 Other", emoji: "📦" },
];

const MarketplacePage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState<Listing[]>([]);
  const [budget,setBudget] = useState("");
  const [failed,setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"date" | "matches" | "price_low" | "price_high">("date");
  const [isPostOpen, setIsPostOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [activeChatListingId, setActiveChatListingId] = useState<string | null>(null);
  const [tab, setTab] = useState(() => {
    const view = new URLSearchParams(window.location.search).get("view");
    return view === "my" || view === "chat" ? view : "browse";
  });

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/auth?next=marketplace", {replace:true}); return; }
      setUser(session.user);
    };
    init();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) navigate("/auth?next=marketplace", {replace:true}); else setUser(session.user);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const loadListings = useCallback(async () => {
    setFailed(false); setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from("marketplace_listings")
        .select("*")
        .eq("is_sold", false)
        .order("is_urgent", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;

      const items = (data || []) as any[];
      const listingIds = items.map((l: any) => l.id);
      const userIds = [...new Set(items.map((l: any) => l.user_id))];

      const [imagesRes, profilesRes] = await Promise.all([
        listingIds.length > 0
          ? (supabase as any).from("marketplace_listing_images").select("*").in("listing_id", listingIds).order("position")
          : { data: [], error: null },
        userIds.length > 0
          ? supabase.from("profiles").select("id, full_name, avatar_url").in("id", userIds as string[])
          : { data: [], error: null },
      ]);

      const imagesMap: Record<string, any[]> = {};
      ((imagesRes.data || []) as any[]).forEach((img: any) => {
        if (!imagesMap[img.listing_id]) imagesMap[img.listing_id] = [];
        imagesMap[img.listing_id].push(img);
      });

      const profilesMap: Record<string, any> = {};
      ((profilesRes.data || []) as any[]).forEach((p: any) => { profilesMap[p.id] = p; });

      setListings(items.map((l: any) => ({
        ...l,
        images: imagesMap[l.id] || [],
        seller: profilesMap[l.user_id] || null,
      })));
    } catch (error: any) {
      setFailed(true);
      toast({ title: "Error loading listings", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (user) loadListings();
  }, [user, loadListings]);

  // Handle browser back button — return to browse state instead of leaving marketplace
  useEffect(() => {
    const isSubView = selectedListing || (activeChatListingId && tab === "chat") || tab !== "browse";
    if (isSubView) {
      window.history.pushState({ marketplaceView: true }, "");
    }

    const handlePopState = () => {
      if (selectedListing) {
        setSelectedListing(null);
      } else if (activeChatListingId && tab === "chat") {
        setActiveChatListingId(null);
        setTab("browse");
      } else if (tab !== "browse") {
        setTab("browse");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [selectedListing, activeChatListingId, tab]);

  const [savedOnly, setSavedOnly] = useState(() => new URLSearchParams(window.location.search).get("view") === "saved");
  const [saved, setSaved] = useState<string[]>([]);
  const storageKey = user && "niu:saved:" + user.id;
  useEffect(() => {
    if (!storageKey) return setSaved([]);
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
      setSaved(Array.isArray(ids) ? ids.filter(id => typeof id === "string") : []);
    } catch { setSaved([]); }
  }, [storageKey]);
  const toggleSaved = (id: string) => {
    if (!storageKey) return;
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { toast({title:"Changes will only last until you leave this page."}); }
  };
  function clearFilters() {setBudget("");setSearch("");setSelectedCategory(null);setSortBy("date");setSavedOnly(false)}
  const seeds = listings.filter(l=>saved.includes(l.id)).slice(0,20);
  const relevance = new Map(listings.map(l=>[l.id,saved.includes(l.id) ? -1 :
    Math.max(0,...seeds.map(seed=>similarity(l,seed)+Number(seed.category===l.category)))]));
  const filtered = listings.filter(l => {
    if (budget && !l.is_free && Number(l.price)>Number(budget)) return false;
    if (savedOnly && !saved.includes(l.id)) return false;
    if (selectedCategory && selectedCategory !== "all") {
      if (selectedCategory === "free") { if (!l.is_free) return false; }
      else if (l.category !== selectedCategory) return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return l.title.toLowerCase().includes(q) || (l.description || "").toLowerCase().includes(q);
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === "matches") return relevance.get(b.id)! - relevance.get(a.id)!;
    if (sortBy === "price_low") return a.price - b.price;
    if (sortBy === "price_high") return b.price - a.price;
    return 0;
  });

  if (selectedListing) {
    return (
      <ListingDetail
        listing={selectedListing}
        user={user}
        onBack={() => setSelectedListing(null)}
        onChat={(listingId) => { setActiveChatListingId(listingId); setSelectedListing(null); setTab("chat"); }}
        onRefresh={loadListings}
      />
    );
  }

  if (activeChatListingId && tab === "chat") {
    return (
      <main className="mx-auto max-w-5xl px-3 pb-24 pt-4 sm:px-4 md:px-6 md:pt-8">
        <div className="mb-3">
          <Button variant="ghost" size="sm" className="rounded-xl text-xs gap-1.5" onClick={() => { setActiveChatListingId(null); setTab("browse"); }}>
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Market
          </Button>
        </div>
        <MarketplaceChat
          listingId={activeChatListingId}
          user={user}
          onBack={() => { setActiveChatListingId(null); setTab("browse"); }}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-3 pb-24 pt-4 sm:px-4 md:px-6 md:pt-8">
      <PageHeader art={tab==="browse" ? selectedCategory || "marketplace" : tab==="chat" ? "qa" : "store"} icon="🏪" title="NIU Bazaar" subtitle="Buy, sell or give away items on campus.">
        <Button size="sm" className="h-8 rounded-full text-xs px-4" onClick={() => setIsPostOpen(true)}>
          <Plus className="h-3.5 w-3.5 mr-1" /> Sell Item
        </Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="h-auto w-full justify-start gap-1 rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-1.5 flex-wrap">
          <TabsTrigger value="browse" className="rounded-xl text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5 px-3 py-1.5">
            <ShoppingBag className="h-3.5 w-3.5" /> Browse
          </TabsTrigger>
          <TabsTrigger value="my" className="rounded-xl text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5 px-3 py-1.5">
            <Package className="h-3.5 w-3.5" /> Mine
          </TabsTrigger>
          <TabsTrigger value="wanted" className="rounded-xl text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5 px-3 py-1.5">
            <Megaphone className="h-3.5 w-3.5" /> Wanted
          </TabsTrigger>
          <TabsTrigger value="chat" className="rounded-xl text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5 px-3 py-1.5">
            <MessageCircle className="h-3.5 w-3.5" /> Chats
          </TabsTrigger>
        </TabsList>

        <TabsContent value="browse" className="space-y-4 mt-0">
          <button className="flex items-center gap-2 py-2 text-sm font-semibold" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}>
            <Heart className={savedOnly ? "size-5 fill-primary text-primary" : "size-5"}/>
            {savedOnly ? "Show all listings" : "Saved on this device"}
          </button>
          <details className="rounded-2xl border px-4 py-3">
            <summary className="cursor-pointer text-sm font-bold">{selectedCategory ? "Category · "+CATEGORIES.find(c=>c.id===selectedCategory)?.label : "All categories"}</summary>
            <div className="mt-3">
          <CategoryGrid
            categories={CATEGORIES}
            selected={selectedCategory}
            onSelect={(cat) => setSelectedCategory(cat === selectedCategory ? null : cat)}
          />

            </div>
          </details>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input type="search" aria-label="Search items" placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl h-9 text-xs" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["date", "matches", "price_low", "price_high"] as const).map(s => (
                <button key={s} onClick={() => setSortBy(s)} className={`rounded-full px-3 py-1.5 text-xs min-h-10 font-semibold transition-all border ${sortBy === s ? "bg-primary text-primary-foreground border-primary" : "bg-card/60 text-muted-foreground border-border/40 hover:border-primary/30"}`}>
                  {s === "date" ? "Latest" : s==="matches" ? "For you" : s === "price_low" ? "₹ Low" : "₹ High"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm font-semibold">Max ₹
              <Input inputMode="numeric" aria-label="Maximum price" placeholder="Any" className="w-28" value={budget} onChange={e=>setBudget(e.target.value.replace(/[^0-9]/g,"").slice(0,7))}/>
            </label>
            <button className="p-2 text-sm font-bold text-primary" onClick={clearFilters}>Clear filters</button>
          </div>
          {sortBy==="matches" && <p className="text-sm text-muted-foreground">{savedOnly ? "Turn off Saved to discover similar items." : seeds.length ? "Similar titles and categories to your saved items appear first." : "Save an available listing to personalize this order."}</p>}
          <h2 aria-live="polite" className="text-xl">{savedOnly?"Saved listings":"Browse listings"}{!loading && !failed && " · "+filtered.length}</h2>
          {failed ? <Button onClick={loadListings}>Retry loading listings</Button> : loading ? (
            <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-border/40 bg-card/70 p-3 space-y-2">
                  <Skeleton className="h-32 w-full rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-border/40 bg-card/70 py-12 text-center">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/8 border border-primary/15 flex items-center justify-center mb-3">
                <ShoppingBag className="h-6 w-6 text-primary/50" />
              </div>
              <p className="text-sm font-medium">No items found</p>
              <p className="text-xs text-muted-foreground mt-1">{savedOnly ? "Tap a heart to save an available item." : "Try another category or list an item."}</p>
              {(savedOnly || budget || search || selectedCategory) && <button className="mt-2 p-2 font-bold text-primary" onClick={clearFilters}>Show all items</button>}
            </div>
          ) : (
            <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filtered.map(listing => (
                <div key={listing.id} className="relative grid">
                  <ListingCard listing={listing} onClick={() => setSelectedListing(listing)} />
                  <button aria-label={"Save " + listing.title} aria-pressed={saved.includes(listing.id)} onClick={() => toggleSaved(listing.id)}
                    className="absolute right-1 top-1 grid size-10 place-items-center rounded-full bg-background shadow-sm">
                    <Heart className={saved.includes(listing.id) ? "size-5 fill-primary text-primary" : "size-5"}/>
                  </button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="my" className="mt-0">
          <MyListings user={user} onRefresh={loadListings} onEdit={() => setIsPostOpen(true)} />
        </TabsContent>

        <TabsContent value="wanted" className="mt-0">
          <WantedBoard user={user} />
        </TabsContent>

        <TabsContent value="chat" className="mt-0">
          <MarketplaceChat user={user} onBack={() => setTab("browse")} />
        </TabsContent>
      </Tabs>

      <PostItemDialog open={isPostOpen} onOpenChange={setIsPostOpen} user={user} onSuccess={() => { loadListings(); setIsPostOpen(false); }} />
    </main>
  );
};

export default MarketplacePage;
