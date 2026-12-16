import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

// Private drafts stay in this tab's memory and disappear on sign-out or reload.
const drafts = new Map<string,string>();
const observers = new Set<()=>void>();
function subscribe(fn:()=>void) {
  observers.add(fn);
  return ()=>{ observers.delete(fn); };
}
function notify() { observers.forEach(fn=>fn()); }
supabase.auth.onAuthStateChange(event=>{
  if(event==="SIGNED_OUT") { drafts.clear(); notify(); }
});
export function useDraft(key:string) {
  const value=useSyncExternalStore(subscribe,()=>drafts.get(key)||"");
  function update(next:string) {
    if(next) drafts.set(key,next);
    else drafts.delete(key);
    notify();
  }
  function sent() {
    if(drafts.get(key)===value) update("");
  }
  return [value,update,sent] as const;
}

export function Composer({value,update,send,disabled,limit=500}:{
  value:string; update:(s:string)=>void; send:()=>void; disabled?:boolean; limit?:number
}) {
  const input=useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(()=>{
    const el=input.current;
    if(!el) return;
    el.style.height="auto";
    el.style.height=Math.min(112,el.scrollHeight+2)+"px";
  },[value]);
  return <div className="flex-1 min-w-0">
    <textarea ref={input} value={value} onChange={e=>update(e.target.value)}
      rows={1} maxLength={limit} placeholder="Message…" aria-label="Message"
      className="block w-full resize-none rounded-2xl bg-muted px-3 py-2.5 text-base leading-6"
      onKeyDown={e=>{
        if(e.key==="Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) {
          e.preventDefault();
          if(!disabled && !e.repeat) send();
        }
      }}/>
    {value.length>=limit-60 && <p className="text-xs text-right text-muted-foreground" role="status">{limit-value.length} left</p>}
  </div>;
}

export function ChatStream({children,lastId,mine,extra=""}:{
  children:ReactNode; lastId?:string; mine:boolean; extra?:string
}) {
  const list=useRef<HTMLDivElement>(null);
  const following=useRef(true);
  const [unseen,setUnseen]=useState(false);
  function latest() {
    const el=list.current;
    if(el) el.scrollTop=el.scrollHeight;
    following.current=true;
    setUnseen(false);
  }
  useLayoutEffect(()=>{
    if(following.current || mine || !lastId) latest();
    else setUnseen(true);
  },[lastId,mine]);
  return <>
    <div ref={list} role="log" aria-label="Conversation" className={"chat-stream flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2 "+extra}
      onScroll={e=>{
        const el=e.currentTarget;
        following.current=el.scrollHeight-el.scrollTop-el.clientHeight<48;
        if(following.current) setUnseen(false);
      }}>{children}</div>
    {unseen && <button onClick={latest} className="self-center rounded-full bg-primary px-4 py-2 text-sm text-white">New messages ↓</button>}
  </>;
}
