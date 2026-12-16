import { getSticker } from "@/lib/stickers";

export default function Art({name,className=""}:{name:string;className?:string}) {
  const {id,i,file} = getSticker(name==="study-groups" ? "radar" : name) ?? getSticker("backpack")!;
  return <span aria-hidden="true" data-sticker={id} className={"campus-art "+className}
    style={{backgroundImage:"url(/"+file+".webp)",backgroundPosition:(i%4)*100/3+"% "+Math.floor(i/4)*100/3+"%"}}/>;
}
