import { Preferences } from "@/components/Preferences";
import TodayTasks from "@/components/TodayTasks";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PersonalDashboard from "@/components/PersonalDashboard";
import Art from "@/components/Art";

export default function Account() {
  const [user, setUser] = useState<User | null>();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  if (user === undefined) return <p className="p-8 text-center">Loading account…</p>;
  return <main className="mx-auto max-w-2xl px-4 py-6">
    <div className="flex items-center justify-between mb-5"><h1 className="text-4xl">You</h1><Preferences label="Customize"/></div>
    {user ? <>
      <PersonalDashboard user={user} />
      <TodayTasks key={user.id} userId={user.id} compact/>
      {[
        ["My campus activity","radar","/campus?tab=mine"],
        ["Saved items","crush","/marketplace?view=saved"],
        ["My listings","marketplace","/marketplace?view=my"],
        ["Bazaar chats","qa","/marketplace?view=chat"],
        ["Study circles","materials","/study-groups"],
        ["Study planner","planner","/planner"],
        ["Lost & Found","lost-found","/lost-found"],
      ].map(([label, art, path]) => <Link key={path} data-section={art} to={path} className="flex items-center gap-4 border-b py-3 text-lg font-bold">
        <Art name={art} className="w-14"/>{label}<ChevronRight className="ml-auto size-5 text-primary"/>
      </Link>)}
      <button onClick={() => supabase.auth.signOut()} className="mt-6 w-full rounded-full border py-3 font-bold text-primary">Sign out</button>
    </> : <div className="rounded-3xl bg-muted p-6 text-center">
      <Art name="marketplace" className="mx-auto w-36"/>
      <h2 className="my-4 text-2xl font-bold">Your activity in one place</h2>
      <p className="mb-6">Sign in to see campus posts, listings and chats.</p>
      <Link to="/auth?next=you" className="block rounded-full bg-primary p-3 font-bold text-white">Sign in</Link>
    </div>}
  </main>;
}
