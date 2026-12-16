import { useState } from "react";
import { Backpack, BookOpen, Briefcase, CalendarDays, Camera, Car, Heart, MapPin, MessageCircle, Plug, Search, ShoppingBag, Ticket, Trophy, Users, Utensils } from "lucide-react";
import { getSticker } from "@/lib/stickers";

const icons: Record<string,typeof Car> = {
  ride:Car, events:Ticket, marketplace:ShoppingBag, materials:BookOpen, food:Utensils,
  meal:Utensils, crush:Heart, planner:CalendarDays, "study-groups":Users, radar:MapPin,
  gig:Briefcase, creator:Camera, borrow:Plug, "lost-found":Search, trivia:Trophy, qa:MessageCircle
};

export default function Art({name,className=""}:{name:string;className?:string}) {
  const {id,i,file} = getSticker(name==="study-groups" ? "radar" : name) ?? getSticker("backpack")!;
  const [failed,setFailed] = useState("");
  const Icon = icons[name] || Backpack;
  return <span aria-hidden="true" data-sticker={id} className={"campus-art "+className}>
    {failed===file ? <Icon className="absolute inset-1/4 size-1/2 text-blue-700"/> :
      <img key={file} alt="" draggable={false} src={"/"+file+".webp"} onError={()=>setFailed(file)}
        className="absolute max-w-none pointer-events-none"
        style={{width:"400%",height:"400%",left:-(i%4)*100+"%",top:-Math.floor(i/4)*100+"%"}}/>}
  </span>;
}
