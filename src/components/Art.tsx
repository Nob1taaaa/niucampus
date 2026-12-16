const objects = ["ride","events","marketplace","materials","food","radar","borrow","creator","gig","lost-found","planner","trivia","crush","qa","backpack","meal"];

export default function Art({ name, className = "" }: { name: string; className?: string }) {
  const index = objects.indexOf(name === "study-groups" ? "radar" : name);
  const i = index < 0 ? objects.indexOf("backpack") : index;
  return <span aria-hidden="true" className={"campus-art " + className}
    style={{backgroundPosition: (i % 4) * 100 / 3 + "% " + Math.floor(i / 4) * 100 / 3 + "%"}} />;
}
