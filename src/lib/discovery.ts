export const topics: Record<string,string> = {
  ride:"Rides", food:"Food", borrow:"Borrow", gig:"Gigs", creator:"Creators", radar:"Meetups"
};

type Entry = {kind:string; created_at:string; expires_at:string|null};

// Short-lived interests get a modest head start. Recency wins as posts age.
export function ranked<T extends Entry>(posts: T[], interests: string[], now = Date.now(), recent:string[] = []): T[] {
  const candidates = posts.filter(p => Object.prototype.hasOwnProperty.call(topics,p.kind) &&
    (!p.expires_at || Date.parse(p.expires_at)>now));
  if (!interests.length && !recent.length) return candidates;
  const seen = new Set<string>();
  const results: T[] = [];
  const score = (p:T) => {
    const hours = Math.max(0, now-Date.parse(p.created_at))/3600000;
    const affinity = Math.min(3,recent.filter(k=>k===p.kind).length);
    return (1+affinity*0.2)*Math.pow(0.5,hours/6)*(interests.includes(p.kind)?2:1)*(seen.has(p.kind)?0.65:1);
  };
  while (results.length<3 && candidates.length) {
    const best = candidates.reduce((a,b) => score(b)>score(a)?b:a);
    seen.add(best.kind);
    results.push(best);
    candidates.splice(candidates.indexOf(best),1);
  }
  return results;
}
