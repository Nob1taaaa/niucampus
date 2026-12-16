import StickerPicker from "./StickerPicker";
import { getSticker } from "@/lib/stickers";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/dialog";

export const services = [
  ["Rides","ride","/campus?tab=ride"], ["Events","events","/events"],
  ["Bazaar","marketplace","/marketplace"], ["Study","materials","/materials"],
  ["Food","food","/campus?tab=food"], ["Connect","crush","/crush"],
  ["Planner","planner","/planner"], ["Groups","study-groups","/study-groups"],
  ["Radar","radar","/campus?tab=radar"], ["Gigs","gig","/campus?tab=gig"],
  ["Creators","creator","/campus?tab=creator"], ["Borrow","borrow","/campus?tab=borrow"],
  ["Lost items","lost-found","/lost-found"], ["Trivia","trivia","/trivia"], ["Ask AI","qa","/qa"]
];
const initial = { sticker:"backpack", theme:"Light", accent:"Blue", compact:false, calm:false, pins:services.slice(0,4).map(s=>s[1]) };
const key = "niu:appearance:v4";
const themes = ["Light","Dark","System"];
const accents = ["Blue","Violet","By section"];

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    if (themes.includes(v?.theme) && accents.includes(v.accent) && Array.isArray(v.pins)
      && v.pins.length===4 && new Set(v.pins).size===4 && v.pins.every((id:string)=>services.some(s=>s[1]===id))) {
      return {sticker:getSticker(v.sticker) ? String(v.sticker) : initial.sticker,theme:String(v.theme),accent:String(v.accent),compact:v.compact===true,calm:v.calm===true,pins:v.pins as string[]};
    }
  } catch { /* Storage may be unavailable in private browsing. */ }
  return initial;
}
let current = read();
const listeners = new Set<()=>void>();
function subscribe(fn:()=>void) {
  listeners.add(fn);
  return ()=>{listeners.delete(fn)};
}
export function usePreferences() {
  return useSyncExternalStore(subscribe,()=>current);
}
export function Appearance() {
  const prefs = usePreferences();
  useLayoutEffect(()=>{
    const root=document.documentElement;
    const system=matchMedia("(prefers-color-scheme: dark)");
    const update=()=>root.classList.toggle("dark",prefs.theme==="Dark" || (prefs.theme==="System" && system.matches));
    update();
    system.addEventListener("change",update);
    root.dataset.accent=prefs.accent;
    root.classList.toggle("compact",prefs.compact);
    root.classList.toggle("calm",prefs.calm);
    return ()=>system.removeEventListener("change",update);
  },[prefs]);
  return null;
}

export function Preferences({label}:{label?:string}) {
  const prefs=usePreferences();
  const [temporary,setTemporary]=useState(false);
  const [open,setOpen]=useState(false);
  function change(patch:Partial<typeof initial>) {
    current={...current,...patch};
    try { localStorage.setItem(key,JSON.stringify(current)); setTemporary(false); }
    catch { setTemporary(true); }
    listeners.forEach(fn=>fn());
  }
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <button className="inline-flex items-center justify-center gap-2 min-h-10 min-w-10 text-sm font-bold" aria-label={label||"Customize campus"}>
        <SlidersHorizontal className="size-5"/>{label}
      </button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[94vw] overflow-y-auto rounded-3xl p-5">
      <DialogTitle>Make it yours</DialogTitle>
      <DialogDescription>{temporary?"Storage unavailable. Changes last until reload.":"Changes apply immediately on this browser, including for visitors."}</DialogDescription>
      {([["theme","Appearance",themes],["accent","Button color",accents]] as const).map(([field,title,options])=>
        <fieldset key={field}><legend className="font-bold">{title}</legend>
          <div className="choices flex-wrap">{options.map(option=><button key={option} aria-pressed={prefs[field]===option} onClick={()=>change({[field]:option})}>{option}</button>)}</div>
        </fieldset>)}
      <StickerPicker label="Home sticker" value={prefs.sticker} onChange={sticker=>change({sticker,compact:false})}/>
      {prefs.compact && <p className="text-xs text-muted-foreground">Choosing a sticker turns off compact mode.</p>}
      <fieldset><legend className="font-bold">Home shortcuts</legend>
        <p className="mb-2 text-sm text-muted-foreground">Choosing a pinned service swaps its position.</p>
        <div className="grid grid-cols-2 gap-2">{prefs.pins.map((id,i)=>
          <label key={i} className="flex items-center gap-1 rounded-xl bg-muted px-2 text-sm">
            {i+1}<select className="min-w-0 flex-1 bg-transparent py-3 font-semibold" aria-label={"Shortcut "+(i+1)} value={id} onChange={e=>{
              const pins=[...prefs.pins];
              const other=pins.indexOf(e.target.value);
              if(other>=0) pins[other]=id;
              pins[i]=e.target.value;
              change({pins});
            }}>{services.map(([name,value])=><option key={value} value={value}>{name}</option>)}</select>
          </label>)}</div>
      </fieldset>
      {([["compact","Compact layout"],["calm","Reduce motion"]] as const).map(([field,title])=>
        <label key={field} className="flex items-center justify-between font-semibold">{title}
          <input type="checkbox" className="size-5 accent-primary" checked={prefs[field]} onChange={e=>change({[field]:e.target.checked})}/>
        </label>)}
      <div className="flex gap-4"><button className="text-sm font-semibold" onClick={()=>change(initial)}>Reset defaults</button>
        <button className="flex-1 rounded-2xl bg-primary py-3 font-bold text-white" onClick={()=>setOpen(false)}>Done</button></div>
    </DialogContent>
  </Dialog>
}
