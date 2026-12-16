export const bazaarArt = ["books","electronics","room","clothes","sports","free","other","calculator",
  "cycle","shoes","phone","watch","earbuds","chair","cricket","jeans"];
export const activityArt = ["lock","map","saved","store","music","football","code","design",
  "coffee","sandwich","noodles","pizza","taxi","metro","notes","mic"];

const essentials = ["ride","events","marketplace","materials","food","radar","borrow","creator","gig","lost-found","planner","trivia","crush","qa","backpack","meal"];
const everyday = ["basketball","badminton","chess","gaming","umbrella","lab coat","drafter","iron","bottle","glasses","wallet","id card","ice cream","burger","rice","milkshake"];
const extras = ["flowers","paper plane","sunglasses","vinyl","graduation","microscope","plant","alarm","bus","scooter","camping","suitcase","movie","radio","jersey","cake"];
export const sheets = [
  {name:"Campus",file:"campus-ink",ids:essentials,labels:["Auto","Tickets","Tote","Textbooks","Momos","Friends","Charger","Camera","Laptop","Keys","Planner","Trophy","Letter","Chat","Backpack","Lunch"]},
  {name:"Bazaar",file:"items",ids:bazaarArt,labels:["Book","Headphones","Lamp","Hoodie","Football","Gift","Parcel","Calculator","Bicycle","Sneakers","Phone","Watch","Earbuds","Chair","Cricket","Jeans"]},
  {name:"Activities",file:"activities",ids:activityArt,labels:["Lock","Map","Bookmark","Shop","Guitar","Goal","Code","Paints","Coffee","Sandwich","Noodles","Pizza","Taxi","Metro","Notes","Microphone"]},
  {name:"Daily life",file:"daily",ids:everyday,labels:everyday},
  {name:"Extras",file:"extras",ids:extras,labels:extras},
];
export const stickers = sheets.flatMap(sheet=>sheet.ids.map((id,i)=>({
  id, label:sheet.labels[i][0].toUpperCase()+sheet.labels[i].slice(1), file:sheet.file, i
})));
const lookup = new Map(stickers.map(item=>[item.id,item]));
export function getSticker(id:string) { return lookup.get(id); }

const rules: [RegExp,string][] = [
  [/\b(id card|identity card|student id|college id|idcard)\b/i,"id card"],
  [/\b(lab coat|labcoat|apron)\b/i,"lab coat"],
  [/\b(ice cream|icecream|amul parlour|kulfi)\b/i,"ice cream"],
  [/\b(cricket|batting|bats?)\b/i,"cricket"],
  [/\b(badminton|shuttlecock)\b/i,"badminton"],
  [/\b(games?|gaming|esports|controller|playstation)\b/i,"gaming"],
  [/\b(glasses|spectacles|specs)\b/i,"glasses"],
  [/\b(burgers?)\b/i,"burger"],
  [/\b(dinner|thali|rice|hostel mess|biryani|rajma)\b/i,"rice"],
  [/\b(milkshakes?|shakes?|smoothies?)\b/i,"milkshake"],
  [/\b(clapperboard|cinema|movies?|films?|video edit)\b/i,"movie"],
  [/\b(daisies|bouquet|flowers?)\b/i,"flowers"],
  [/\b(alarm|clock)\b/i,"alarm"],
  [/\b(scooter|scooty|activa)\b/i,"scooter"],
  [/\b(luggage|trolley|suitcase)\b/i,"suitcase"],
  [/\b(camping|trek|tent)\b/i,"camping"],
  [/\b(graduation|convocation|alumni)\b/i,"graduation"],
  [/\b(cakes?|birthday)\b/i,"cake"],
  [/\b(science|biology|microscope)\b/i,"microscope"],
  [/\b(plants?|gardening)\b/i,"plant"],
  [/\b(umbrellas?)\b/i,"umbrella"],
  [/\b(bottles?|flask)\b/i,"bottle"],
  [/\b(basketball|chess|drafter|iron|wallet|sunglasses|vinyl|bus|radio|jersey)\b/i,"$literal"],
  [/\b(chargers?|cables?|power ?banks?)\b/i,"borrow"],
  [/\b(backpacks?|rucksacks?|school bags?)\b/i,"backpack"],
  [/\b(totes?|bags?)\b/i,"marketplace"],
  [/\b(earbuds?|earphones?|airpods?|buds|tws)\b/i,"earbuds"],
  [/\b(headphones?|headsets?)\b/i,"electronics"],
  [/\b(calculators?|casio)\b/i,"calculator"],
  [/\b(laptops?|macbooks?)\b/i,"gig"],
  [/\b(phones?|iphones?|mobiles?|smartphones?)\b/i,"phone"],
  [/\b(cameras?|dslr|photography|photographers?|video editing|reels?)\b/i,"creator"],
  [/\b(watches|watch|smartwatch)\b/i,"watch"],
  [/\b(chairs?|stools?)\b/i,"chair"],
  [/\b(lamps?|lights?)\b/i,"room"],
  [/\b(hoodies?|sweatshirts?)\b/i,"clothes"],
  [/\b(jeans|denim|trousers|pants)\b/i,"jeans"],
  [/\b(sneakers?|shoes?|trainers?|walk)\b/i,"shoes"],
  [/\b(bicycles?|cycles?)\b/i,"cycle"],
  [/\b(football|soccer|futsal)\b/i,"football"],
  [/\b(guitars?|jam|music|concert|band)\b/i,"music"],
  [/\b(mic|microphones?|karaoke|debate|poetry|standup|anchoring|voiceover)\b/i,"mic"],
  [/\b(painting|art|design|sketching|drawing)\b/i,"design"],
  [/\b(programming|hackathon|coding|code|tech|technical)\b/i,"code"],
  [/\b(notes?|notebooks?|writing|pens?|scriptwriter)\b/i,"notes"],
  [/\b(books?|textbooks?|novels?|library|study)\b/i,"books"],
  [/\b(coffee|chai|tea|nescafe|café|cafe)\b/i,"coffee"],
  [/\b(maggi|noodles?|ramen)\b/i,"noodles"],
  [/\b(pizza|pizzas)\b/i,"pizza"],
  [/\b(sandwich|sandwiches)\b/i,"sandwich"],
  [/\bmomos?\b/i,"food"],
  [/\b(cab|taxi|uber|ola)\b/i,"taxi"],
  [/\bmetro\b/i,"metro"],
  [/\b(auto|rickshaw)\b/i,"ride"],
  [/\b(keys?|keychains?)\b/i,"lost-found"]
];

export function stickerFor(title:string, fallback:string, context="") {
  const match=(text:string)=>{
    if (/\b(books?|textbooks?|novels?)\b/i.test(text)) return "books";
    if (/\b(notes?|notebooks?)\b/i.test(text)) return "notes";
    if (/\b(open mic|microphones?)\b/i.test(text)) return "mic";
    if (/\b(phone charger|laptop charger|charging cable)\b/i.test(text)) return "borrow";
    if (/\b(football|cricket|basketball) jerseys?\b/i.test(text)) return "jersey";
    for(const [pattern,id] of rules) {
      const hit=text.match(pattern);
      if(hit) return id==="$literal" ? hit[0].toLowerCase() : id;
    }
  };
  return match(title) || match(context) || fallback;
}


const spots:Record<string,string> = {"Main Canteen":"sandwich","Nescafe":"coffee","Amul Parlour":"ice cream","Hostel Mess":"rice","Maggi Point":"noodles"};
export function postSticker(kind:string,title:string,location="",choice="") {
  if(getSticker(choice)) return choice;
  if(kind==="ride") {
    const transport=stickerFor(title,"",location);
    return ["metro","taxi","bus","cycle","scooter"].includes(transport) ? transport : "ride";
  }
  if(kind==="food") return stickerFor(title, Object.prototype.hasOwnProperty.call(spots,location) ? spots[location] : "meal");
  return stickerFor(title,kind);
}
