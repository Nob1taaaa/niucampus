const minute = 60000;
export function campusInput(ms:number) {
  return new Date(ms + 330 * minute).toISOString().slice(0,16);
}
export function campusTime(input:string) {
  return Date.parse(input + ":00+05:30");
}
export function campusLabel(ms:number) {
  return new Date(ms).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
}
export function timedMatches<T extends {payload?:{startsAt?:string};status:string}>(posts:T[], target:number, now:number) {
  const distance = (p:T) => Math.abs(Date.parse(p.payload?.startsAt || "") - target);
  return posts.filter(p=>p.status==="open" && Date.parse(p.payload?.startsAt || "")>=now && distance(p)<=30*minute)
    .sort((a,b)=>distance(a)-distance(b));
}
type Item = {title:string;description?:string|null;location?:string|null};
function words(text:string) {
  return new Set((text.toLowerCase().match(/[\p{L}\p{M}\d]+/gu)||[]).filter(w=>w.length>2 && !["lost","found","the","and","with","near","for","campus","niu","from","have","was","this","item"].includes(w)));
}
export function similarity(a:Item,b:Item) {
  const other = words(b.title+" "+(b.description||""));
  const shared = [...words(a.title+" "+(a.description||""))].filter(w=>other.has(w));
  if (!shared.length) return 0;
  return shared.length + Number(shared.some(w=>words(a.title).has(w)&&words(b.title).has(w))) +
    Number(!!a.location && a.location.toLowerCase()===b.location?.toLowerCase());
}
export function revisionDates(exam:string,now:number) {
  const today=campusInput(now).slice(0,10);
  const days=Math.round((Date.parse(exam)-Date.parse(today))/86400000);
  if (!(days>0)) return [];
  return [...new Set([0,1,3,7,14,days-1].filter(d=>d<days))].sort((a,b)=>a-b)
    .map(d=>new Date(Date.parse(today)+d*86400000).toISOString().slice(0,10));
}
