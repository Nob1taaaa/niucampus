import Art from "@/components/Art";
import { stickerFor } from "@/lib/stickers";
import { useState, useEffect } from "react";
import { CalendarDays, MapPin, ArrowRight, Search, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User } from "@supabase/supabase-js";
import type { Tables } from "@/integrations/supabase/types";
import PageHeader from "@/components/PageHeader";
import EventsSkeleton from "@/components/skeletons/EventsSkeleton";
import { moderateContent } from "@/lib/moderation";

type Event = Tables<"events">;

const EventsPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [period,setPeriod] = useState("Upcoming");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [interestedEvents, setInterestedEvents] = useState<Set<string>>(new Set());
  const [isAddEventDialogOpen, setIsAddEventDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newEventForm, setNewEventForm] = useState({
    title: "", description: "", event_date: "", location: "", category: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/auth?next=events", {replace:true}); return; }
      setUser(session.user);
    };
    init();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) navigate("/auth?next=events", {replace:true});
      else setUser(session.user);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      Promise.all([loadEvents(), loadInterestedEvents()]);
    }
  }, [user]);

  const loadEvents = async () => {
    try {
      const { data, error } = await supabase.from("events").select("*").order("event_date", { ascending: true });
      if (error) throw error;
      setEvents(data || []);
    } catch (error: any) {
      toast({ title: "Error loading events", description: error.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  const loadInterestedEvents = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from("event_attendees").select("event_id").eq("user_id", user.id);
      if (error) throw error;
      setInterestedEvents(new Set(data?.map(item => item.event_id) || []));
    } catch (error: any) { console.error("Error loading interested events:", error); }
  };

  const isPastEvent = (event: Event) => new Date(event.event_date) < new Date(new Date().toDateString());

  const favorites = new Set(events.filter(e=>interestedEvents.has(e.id) && e.category).map(e=>e.category.toLowerCase().trim()));
  const filteredEvents = events
    .filter((event) => {
      const start = new Date(event.event_date);
      if (period==="For you" && (isPastEvent(event) || interestedEvents.has(event.id) || !favorites.has(event.category?.toLowerCase().trim()))) return false;
      if (period === "Saved" && !interestedEvents.has(event.id)) return false;
      if (period === "Today" && start.toDateString() !== new Date().toDateString()) return false;
      if (period === "Upcoming" && isPastEvent(event)) return false;
      const query = search.trim().toLowerCase();
      if (!query) return true;
      return event.title.toLowerCase().includes(query) || event.description?.toLowerCase().includes(query) || event.location?.toLowerCase().includes(query) || event.category?.toLowerCase().includes(query);
    })
    .sort((a, b) => {
      const aPast = isPastEvent(a);
      const bPast = isPastEvent(b);
      if (aPast !== bPast) return aPast ? 1 : -1; // upcoming first
      // upcoming: earliest first; past: most recent first
      return aPast
        ? new Date(b.event_date).getTime() - new Date(a.event_date).getTime()
        : new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
    });

  const handleToggleInterested = async (event: Event) => {
    if (!user) return;
    try {
      if (interestedEvents.has(event.id)) {
        const { error } = await supabase.from("event_attendees").delete().eq("event_id", event.id).eq("user_id", user.id);
        if (error) throw error;
        setInterestedEvents((prev) => { const next = new Set(prev); next.delete(event.id); return next; });
        toast({ title: "Removed interest", description: `${event.title} removed from your list.` });
      } else {
        const { error } = await supabase.from("event_attendees").insert({ event_id: event.id, user_id: user.id });
        if (error) throw error;
        setInterestedEvents((prev) => new Set(prev).add(event.id));
        toast({ title: "Interest marked!", description: `${event.title} added to your list.` });
      }
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };

  const handleRemoveEvent = async (eventId: string) => {
    if (!user) return;
    try {
      const { error } = await supabase.from("events").delete().eq("id", eventId).eq("organizer_id", user.id);
      if (error) throw error;
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      toast({ title: "Event removed" });
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };

  const handleAddEvent = async () => {
    if (!user || submitting) return;
    if (!newEventForm.title.trim() || !newEventForm.description.trim() || !newEventForm.event_date.trim() || !newEventForm.location.trim()) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" }); return;
    }
    setSubmitting(true);
    try {
      const contentToCheck = `${newEventForm.title} ${newEventForm.description} ${newEventForm.location} ${newEventForm.category}`;
      const modResult = await moderateContent(contentToCheck, "event");
      if (!modResult.safe) {
        toast({ title: "⚠️ Content not allowed", description: modResult.reason || "Please use appropriate language.", variant: "destructive" });
        return;
      }
      const { data, error } = await supabase.from("events").insert({
        title: newEventForm.title.trim(), description: newEventForm.description.trim(),
        event_date: new Date(newEventForm.event_date).toISOString(), location: newEventForm.location.trim(),
        category: newEventForm.category.trim() || "general", organizer_id: user.id,
      }).select().single();
      if (error) throw error;
      setEvents((prev) => [data, ...prev]);
      toast({ title: "Event added!" });
      setIsAddEventDialogOpen(false);
      setNewEventForm({ title: "", description: "", event_date: "", location: "", category: "" });
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
    finally { setSubmitting(false); }
  };

  if (loading) return <EventsSkeleton />;

  return (
    <main className="mx-auto max-w-5xl px-3 pb-24 pt-4 sm:px-4 md:px-6 md:pt-8">
      <PageHeader icon="📅" title="Campus Events" subtitle="Workshops, fests, club meets, and guest lectures across campus.">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-primary/20 bg-primary/5 text-xs text-foreground">
            <CalendarDays className="h-3 w-3 mr-1 text-primary" /> {events.length} events
          </Badge>
          <Button size="sm" className="h-8 rounded-full text-xs" onClick={() => setIsAddEventDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Event
          </Button>
        </div>
      </PageHeader>

      <div className="choices mb-2">
        {["Upcoming","Today","Saved","For you","All"].map(label=><button key={label} aria-pressed={label===period} onClick={()=>setPeriod(label)}>{label}</button>)}
      </div>
      <section className="mb-6 rounded-2xl border border-primary/12 bg-card/60 backdrop-blur-sm p-3">
        <div className="flex items-center gap-2 rounded-full border border-primary/15 bg-background/60 px-3 py-2">
          <Search className="h-4 w-4 text-primary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title, location, or category..."
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
          />
        </div>
      </section>

      {/* Events grid */}
      {filteredEvents.length === 0 ? (
        <Card className="border-primary/12 bg-card/70 rounded-2xl">
          <CardContent className="py-12 text-center">
            <p className="text-base font-semibold text-foreground">No events in this view</p>
            <p className="text-sm text-muted-foreground mt-1">Try a different date or clear your search.</p>
            {period==="For you" && <p>Save an event to find upcoming events in the same category.</p>}
          <Button size="sm" className="mt-4 rounded-full" onClick={() => {setSearch(""); setPeriod("All")}}>Show all events
            </Button>
          </CardContent>
        </Card>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2">
          {filteredEvents.map((event) => {
            const past = isPastEvent(event);
            return (
            <Card key={event.id} className={`hover-scale group border-primary/12 bg-card/70 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden transition-all hover:shadow-md hover:border-primary/25 ${past ? "opacity-75" : ""}`}>
              <div className={`h-1.5 ${past ? "bg-gradient-to-r from-muted-foreground/30 to-muted-foreground/10" : "bg-gradient-to-r from-primary via-primary/60 to-accent-foreground/40"}`} />
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <Art name={stickerFor(event.title,"events",event.category||"")} className="w-12"/>
                  <CardTitle className="min-w-0 flex-1 break-words text-base font-bold text-foreground leading-snug">{event.title}</CardTitle>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {past && (
                      <Badge variant="outline" className="border-muted text-muted-foreground text-[0.6rem] font-semibold">
                        ✓ Past
                      </Badge>
                    )}
                    {event.category && (
                      <Badge className="bg-primary/10 border-primary/25 text-primary text-xs font-semibold">
                        {event.category}
                      </Badge>
                    )}
                  </div>
                </div>
                {event.description && (
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className={`font-semibold text-xs ${past ? "bg-muted/30 border-muted text-muted-foreground" : "bg-primary/8 border-primary/20 text-primary"}`}>
                    <CalendarDays className="h-3 w-3 mr-1" />
                    {new Date(event.event_date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", hour:"numeric", minute:"2-digit" })}
                  </Badge>
                  {event.location && (
                    <Badge variant="outline" className="bg-accent/15 border-accent-foreground/15 text-accent-foreground text-xs">
                      <MapPin className="h-3 w-3 mr-1" /> {event.location}
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {!past && <a target="_blank" rel="noopener noreferrer" className="mr-auto py-3 text-sm font-bold text-primary"
                    href={"https://calendar.google.com/calendar/render?" + new URLSearchParams({
                      action:"TEMPLATE", text:event.title, location:event.location || "",
                      dates:[0,60].map(minutes=>new Date(Date.parse(event.event_date)+minutes*60000).toISOString().replace(/[-:]/g,"").replace(".000Z","Z").replace(/\.\d{3}Z$/,"Z")).join("/")
                    })}>Calendar · 1 hr</a>}
                  {user && event.organizer_id === user.id && (
                    <Button size="sm" variant="outline" className="h-8 rounded-full px-3 text-xs border-destructive/20 text-destructive hover:bg-destructive/5" onClick={() => handleRemoveEvent(event.id)}>
                      Remove
                    </Button>
                  )}
                  {!past && (
                    <Button
                      size="sm"
                      className={`h-8 rounded-full px-4 text-xs font-semibold ${interestedEvents.has(event.id) ? "bg-primary/10 text-primary border border-primary/25 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/25" : ""}`}
                      variant={interestedEvents.has(event.id) ? "outline" : "default"}
                      onClick={() => handleToggleInterested(event)}
                    >
                      {interestedEvents.has(event.id) ? "Remove from saved" : <>Save event <ArrowRight className="ml-1 h-3 w-3" /></>}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
            );
          })}
        </section>
      )}

      {/* Add Event Dialog */}
      <Dialog open={isAddEventDialogOpen} onOpenChange={setIsAddEventDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] rounded-2xl p-0 flex flex-col">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle>📅 Add a new event</DialogTitle>
            <DialogDescription>Fill in the details. Visible to all students.</DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 px-6 overflow-y-auto">
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Event title *</Label>
                <Input id="title" placeholder="e.g. Club showcase" value={newEventForm.title} onChange={(e) => setNewEventForm((p) => ({ ...p, title: e.target.value }))} className="rounded-xl" onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "center" }), 300)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea id="description" placeholder="Brief description" value={newEventForm.description} onChange={(e) => setNewEventForm((p) => ({ ...p, description: e.target.value }))} rows={3} className="rounded-xl" onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "center" }), 300)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="event_date">Date & Time *</Label>
                <Input id="event_date" type="datetime-local" value={newEventForm.event_date} onChange={(e) => setNewEventForm((p) => ({ ...p, event_date: e.target.value }))} className="rounded-xl" onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "center" }), 300)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="location">Location *</Label>
                  <Input id="location" placeholder="e.g. Room 301" value={newEventForm.location} onChange={(e) => setNewEventForm((p) => ({ ...p, location: e.target.value }))} className="rounded-xl" onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "center" }), 300)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Input id="category" placeholder="e.g. Technical" value={newEventForm.category} onChange={(e) => setNewEventForm((p) => ({ ...p, category: e.target.value }))} className="rounded-xl" onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "center" }), 300)} />
                </div>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="px-6 pb-6 pt-2">
            <Button variant="outline" onClick={() => setIsAddEventDialogOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleAddEvent} className="rounded-xl" disabled={submitting}>{submitting ? "Adding..." : "Add Event"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
};

export default EventsPage;
