import { postSticker } from "@/lib/stickers";
import { services, usePreferences } from "./Preferences";
import { ranked, topics } from "@/lib/discovery";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import Art from "./Art";

const features = [
  {label:"Campus", title:"What’s on at NIU?", action:"Explore campus", art:"backpack", to:"/campus"},
  {label:"Lunch", title:"Who’s up for lunch?", action:"Find a table", art:"food", to:"/campus?tab=food"},
  {label:"Travel", title:"Split the ride home.", action:"Find a ride", art:"ride", to:"/campus?tab=ride"},
  {label:"Shop", title:"Buy less. Reuse more.", action:"Browse Bazaar", art:"marketplace", to:"/marketplace"},
  {label:"Study", title:"One topic at a time.", action:"Plan a session", art:"planner", to:"/planner"},
];
export function Spotlight({name}:{name?:string}) {
  const {pins,sticker}=usePreferences();
  const shortcuts=pins.map(id=>services.find(s=>s[1]===id)!);
  const first=typeof name==="string" ? name.trim().split(/\s+/)[0] : "";
  const [index,setIndex] = useState(0);
  const item = features[index];
  return <>
    <div className="choices highlights mb-2" aria-label="Highlights">
      {features.map((f,i)=><button key={f.label} data-section={f.art} aria-pressed={index===i} onClick={()=>setIndex(i)}>{f.label}</button>)}
    </div>
    <Link data-section={item.art} key={item.art} to={item.to} className="spotlight arrive flex items-center justify-between overflow-hidden rounded-[26px] p-4 sm:px-10">
      <div className="w-[54%] min-w-0 [overflow-wrap:anywhere]">
        <h1 className="text-[clamp(1.6rem,7.6vw,3.85rem)] leading-[1.04]">{index===0 && first ? "Hey, "+first+"!" : item.title}</h1>
        <span className="mt-5 inline-flex items-center gap-1 rounded-full bg-primary text-white px-3 py-3 text-sm font-extrabold shadow-sm sm:px-5">{item.action}<ArrowUpRight className="size-4"/></span>
      </div>
      <Art name={index===0 ? sticker : item.art} className="w-[46%] max-w-64 !mix-blend-multiply"/>
    </Link>
    <nav aria-label="Shortcuts" className="my-3 grid grid-cols-4 gap-2">
      {shortcuts.map(([title,art,to])=><Link key={to} data-section={art} to={to} className="shortcut flex flex-col items-center rounded-2xl py-2 gap-1 text-sm font-bold">
        <Art name={art} className="w-full max-w-20"/>{title}
      </Link>)}
    </nav>
  </>;
}

export function Activity({userId,term}:{userId:string;term:string}) {
  const key = "niu:interests:"+userId;
  const [interests, setInterests] = useState<string[]>(()=>{
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(stored) ? stored.filter(k=>Object.prototype.hasOwnProperty.call(topics,k)) : [];
    } catch { return []; }
  });
  const historyKey = key+":recent";
  const [recent,setRecent] = useState<string[]>(()=>{
    try {
      const items = JSON.parse(localStorage.getItem(historyKey)||"[]");
      return Array.isArray(items) ? items.filter(k=>Object.prototype.hasOwnProperty.call(topics,k)).slice(0,12) : [];
    } catch { return []; }
  });
  function remember(items:string[]) {
    setRecent(items);
    try { localStorage.setItem(historyKey,JSON.stringify(items)); } catch { setTemporary(true); }
  }
  const [personal,setPersonal] = useState(interests.length>0 || recent.length>0);
  const [editing,setEditing] = useState(false);
  const [temporary,setTemporary] = useState(false);
  function toggle(kind:string) {
    const next = interests.includes(kind) ? interests.filter(t=>t!==kind) : [...interests,kind];
    setInterests(next);
    setPersonal(next.length>0);
    try { localStorage.setItem(key,JSON.stringify(next)); setTemporary(false); }
    catch { setTemporary(true); }
  }
  const {data, isLoading,isError,refetch} = useQuery({
    queryKey:["discover",userId], refetchInterval:60000, gcTime:0,
    queryFn: async () => {
      const {data,error} = await supabase.from("campus_posts").select("id,kind,title,location,created_at,expires_at,payload")
        .eq("status","open").or("expires_at.is.null,expires_at.gt."+new Date().toISOString())
        .order("created_at",{ascending:false}).limit(150);
      if(error) throw error;
      return data;
    }
  });
  const matches = ranked(data || [], personal && !term ? interests : [], Date.now(), personal && !term ? recent : []).filter(p=>[p.title,p.location,p.kind].join(" ").toLowerCase().includes(term)).slice(0,term?8:3);
  return <section className="mb-6">
    <div className="flex items-center justify-between"><h2 className="text-xl">{term?"Matching posts":"Up next on campus"}</h2><Link className="py-3 text-sm font-bold text-primary" to="/campus">View all</Link></div>
    {!term && <>
      <div className="choices">
        <button aria-pressed={!personal} onClick={()=>setPersonal(false)}>Latest</button>
        <button aria-pressed={personal} onClick={()=>interests.length || recent.length ? setPersonal(true) : setEditing(true)}>For you</button>
        <button aria-expanded={editing} onClick={()=>setEditing(!editing)}>{editing?"Done":"Interests"}</button>
      </div>
      {editing && <div className="my-2 rounded-2xl bg-muted p-4">
        <p className="text-sm">Pick topics to see more of them alongside recent posts. {temporary?"Changes last until you leave.":"Saved on this device."}</p>
        <div className="choices flex-wrap">{Object.entries(topics).map(([k,label])=>
          <button key={k} aria-pressed={interests.includes(k)} onClick={()=>toggle(k)}>{label}</button>)}</div>
        <p className="mt-2 text-sm">For you also uses the last 12 topics opened here on this device.</p>
        {!!recent.length && <button className="py-2 text-primary font-bold" onClick={()=>{remember([]);setPersonal(!!interests.length)}}>Clear recent topics</button>}
      </div>}
    </>}
    {isLoading ? <p role="status">Checking for posts…</p> : isError ? <button onClick={()=>refetch()}>Couldn’t load posts. Retry</button> : matches?.length ? matches.map(p=>
      <Link key={p.id} onClick={()=>remember([p.kind,...recent].slice(0,12))} to={"/campus?tab="+p.kind+"&post="+p.id} className="flex items-center gap-3 border-b py-3">
        <Art name={postSticker(p.kind,p.title,p.location||"",(p.payload as {sticker?:string})?.sticker||"")} className="w-14"/>
        <span className="min-w-0 flex-1"><strong className="block truncate">{p.title}</strong><span className="text-sm text-muted-foreground">{p.location || topics[p.kind]}{personal && !term && interests.includes(p.kind) && " · Your interest"}{personal && !term && !interests.includes(p.kind) && recent.includes(p.kind) && " · Recently explored"}</span></span><ChevronRight className="size-4"/>
      </Link>) : <p className="rounded-2xl bg-muted p-4 text-sm">{term?"No matching open posts.":"No open posts yet. "}{!term && <Link className="font-bold underline" to="/campus?tab=radar">Start a meetup</Link>}</p>}
  </section>;
}
