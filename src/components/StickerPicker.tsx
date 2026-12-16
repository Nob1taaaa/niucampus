import { useRef, useState } from "react";
import { getSticker, sheets, stickers, stickerFor } from "@/lib/stickers";
import Art from "./Art";

export default function StickerPicker({label,value,onChange,automatic}:{
  label:string; value:string; onChange:(id:string)=>void; automatic?:string
}) {
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [group,setGroup]=useState(0);
  const term=query.trim().toLowerCase();
  const active=getSticker(value) ?? getSticker(automatic||"backpack");
  const trigger=useRef<HTMLButtonElement>(null);
  const suggestion=term ? stickerFor(term,"") : "";
  function choose(id:string) {
    onChange(id);
    setOpen(false);
    setQuery("");
    trigger.current?.focus({preventScroll:true});
  }
  const hits=term ? stickers.filter(s=>s.label.toLowerCase().includes(term)||s.id.includes(term)||s.id===suggestion)
    : sheets[group].ids.map(id=>getSticker(id)!);
  return <div className="min-w-0">
    <button ref={trigger} type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-center gap-2 text-sm font-bold">
      {active && <Art name={active.id} className="w-11"/>}{label}
      <span className="ml-auto text-xs text-muted-foreground">{!value?"Auto · ":""}{active?.label} {open?"−":"+"}</span>
    </button>
    {open && <div className="mt-2">
      <input type="search" placeholder="Search 80 stickers" aria-label="Search stickers" value={query}
        onChange={e=>setQuery(e.target.value)} className="w-full rounded-xl bg-muted px-3 py-2"/>
      <div className="my-2 flex flex-wrap gap-1">
        {sheets.map((s,i)=><button key={s.name} type="button" aria-pressed={!term && group===i}
          onClick={()=>{setQuery("");setGroup(i)}} className="rounded-full px-2 py-2 text-xs font-semibold bg-muted aria-pressed:bg-primary aria-pressed:text-white">{s.name}</button>)}
      </div>
      <div key={group+":"+term} className="grid grid-cols-4 gap-1 max-h-64 overflow-auto overscroll-contain" data-vaul-no-drag>
        {hits.map(s=><button key={s.id} type="button" aria-label={s.label} title={s.label} aria-pressed={value===s.id}
          className="rounded-xl border-2 border-transparent bg-card p-1 aria-pressed:border-primary" onClick={()=>choose(s.id)}>
          <Art name={s.id} className="w-full"/>
        </button>)}
      </div>
      {!hits.length && <p role="status" className="text-sm">No matches. Try another word or collection.</p>}
      {automatic && <button type="button" className="py-2 font-bold text-primary" onClick={()=>choose("")}>Choose automatically</button>}
    </div>}
  </div>;
}
