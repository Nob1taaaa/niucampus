import { ChatStream, Composer, useDraft } from "@/components/ChatTools";
import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Send, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import type { User } from "@supabase/supabase-js";

interface Chat {
  id: string; listing_id: string; buyer_id: string; seller_id: string; created_at: string;
  listing_title?: string; other_name?: string;
}

interface Message {
  id: string; chat_id: string; sender_id: string; content: string; created_at: string;
}

interface Props {
  listingId?: string | null;
  user: User | null;
  onBack: () => void;
}

const MarketplaceChat = ({ listingId, user, onBack }: Props) => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg, clearSent] = useDraft(`shop:${user?.id}:${selectedChat}`);
  const [search,setSearch]=useState("");
  const [failed,setFailed]=useState<string|null>(null);
  const results=chats.filter(c=>(c.other_name+" "+c.listing_title).toLowerCase().includes(search.trim().toLowerCase()));
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);


  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data, error } = await (supabase as any)
        .from("marketplace_chats")
        .select("*")
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order("created_at", { ascending: false });
      if (error) { setLoading(false); return; }

      const chatData = ((data || []) as any[]);
      const listingIds = [...new Set(chatData.map((c: any) => c.listing_id))] as string[];
      const otherUserIds = [...new Set(chatData.map((c: any) => c.buyer_id === user.id ? c.seller_id : c.buyer_id))] as string[];

      const [listingsRes, profilesRes] = await Promise.all([
        listingIds.length > 0 ? (supabase as any).from("marketplace_listings").select("id, title").in("id", listingIds) : { data: [] },
        otherUserIds.length > 0 ? supabase.from("profiles").select("id, full_name").in("id", otherUserIds) : { data: [] },
      ]);

      const listingMap: Record<string, string> = {};
      ((listingsRes.data || []) as any[]).forEach((l: any) => { listingMap[l.id] = l.title; });
      const profileMap: Record<string, string> = {};
      ((profilesRes.data || []) as any[]).forEach((p: any) => { profileMap[p.id] = p.full_name || "Student"; });

      const enriched: Chat[] = chatData.map((c: any) => ({
        ...c,
        listing_title: listingMap[c.listing_id] || "Item",
        other_name: profileMap[c.buyer_id === user.id ? c.seller_id : c.buyer_id] || "Student",
      }));

      setChats(enriched);
      if (listingId) {
        const match = enriched.find(c => c.listing_id === listingId);
        if (match) setSelectedChat(match.id);
      }
      setLoading(false);
    };
    load();
  }, [user, listingId]);

  useEffect(() => {
    setMessages([]);
    if (!selectedChat) return;
    let active=true;
    const load = async () => {
      const { data } = await (supabase as any)
        .from("marketplace_messages")
        .select("*")
        .eq("chat_id", selectedChat)
        .order("created_at", { ascending: true });
      if(active) setMessages(prev=>[...(data||[]), ...prev.filter(m=>!data?.some((d:Message)=>d.id===m.id))]);

    };
    load();

    const channel = supabase
      .channel(`market-chat-${selectedChat}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "marketplace_messages", filter: `chat_id=eq.${selectedChat}` },
        (payload) => {
          if(active) setMessages(prev => prev.some(m=>m.id===payload.new.id) ? prev : [...prev, payload.new as Message]);

        }
      )
      .subscribe();

    return () => { active=false; supabase.removeChannel(channel); };
  }, [selectedChat]);

  const currentChat=useRef(selectedChat);
  currentChat.current=selectedChat;
  const handleSend = async () => {
    if (!user || !selectedChat || !newMsg.trim() || sending) return;
    setFailed(null);
    setSending(true);
    const { data,error } = await (supabase as any).from("marketplace_messages").insert({
      chat_id: selectedChat, sender_id: user.id, content: newMsg.trim(),
    }).select().single();
    if (error) setFailed(selectedChat);
    else {
      clearSent();
      if(currentChat.current===selectedChat) setMessages(prev=>prev.some(m=>m.id===data.id) ? prev : [...prev,data]);
    }
    setSending(false);
  };

  if (loading) return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border/40 bg-card/70 p-4 flex gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2 flex-1"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-48" /></div>
        </div>
      ))}
    </div>
  );

  if (selectedChat) {
    const chat = chats.find(c => c.id === selectedChat);
    return (
      <div className="rounded-2xl border border-border/40 bg-card/70 backdrop-blur-sm overflow-hidden flex flex-col" style={{ height: "min(calc(100dvh - 200px), 600px)" }}>
        <div className="flex items-center gap-2 p-3 border-b border-border/40 bg-card/50">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl" aria-label="Back to chats" onClick={() => {setMessages([]);setSelectedChat(null)}}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{chat?.other_name}</p>
            <p className="text-[0.6rem] text-muted-foreground truncate">Re: {chat?.listing_title}</p>
          </div>
        </div>
        <ChatStream lastId={messages[messages.length-1]?.id} mine={messages[messages.length-1]?.sender_id===user?.id}>
          {messages.length === 0 && <p className="text-center text-xs text-muted-foreground py-8">Start the conversation! 💬</p>}
          {messages.map(msg => {
            const isMine = msg.sender_id === user?.id;
            return (
              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-xs ${isMine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted/30 border border-border/40 text-foreground rounded-bl-md"}`}>
                  <p>{msg.content}</p>
                  <p className={`text-[0.72rem] mt-1 ${isMine ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                    {new Date(msg.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            );
          })}
          </ChatStream>
        <div className="p-2 border-t border-border/40 bg-card/50">
          {failed===selectedChat && <p role="alert" className="text-sm text-destructive mb-2">Message not sent. Check your connection and try again.</p>}
          <form onSubmit={e => { e.preventDefault(); handleSend(); }} className="flex gap-2">
            <Composer value={newMsg} update={setNewMsg} send={()=>handleSend()} disabled={sending} limit={2000}/>
            <Button aria-label="Send message" type="submit" size="icon" disabled={sending || !newMsg.trim()} className="h-9 w-9 rounded-xl">
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {chats.length>0 && <input className="w-full rounded-2xl bg-muted px-4" type="search" aria-label="Search chats" placeholder="Search people or items" value={search} onChange={e=>setSearch(e.target.value)}/>}
      {chats.length>0 && !results.length && <p role="status">No conversations match. <button className="font-bold text-primary" onClick={()=>setSearch("")}>Clear search</button></p>}
      {chats.length === 0 ? (
        <div className="rounded-2xl border border-border/40 bg-card/70 py-12 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/8 border border-primary/15 flex items-center justify-center mb-3">
            <MessageCircle className="h-6 w-6 text-primary/50" />
          </div>
          <p className="text-sm font-medium">No conversations yet</p>
          <p className="text-xs text-muted-foreground mt-1">Start chatting by clicking "Chat with Seller" on any listing.</p>
        </div>
      ) : (
        results.map(chat => (
          <button key={chat.id} onClick={() => setSelectedChat(chat.id)} className="w-full rounded-2xl border border-border/40 bg-card/70 backdrop-blur-sm p-3 sm:p-4 flex items-center gap-3 text-left transition-all hover:border-primary/25 hover:bg-card/90">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-accent-foreground flex items-center justify-center text-sm font-bold text-primary-foreground ring-2 ring-primary/20 shrink-0">
              {chat.other_name?.charAt(0)?.toUpperCase() || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate">{chat.other_name}</p>
              <p className="text-[0.6rem] text-muted-foreground truncate">Re: {chat.listing_title}</p>
            </div>
          </button>
        ))
      )}
    </div>
  );
};

export default MarketplaceChat;
