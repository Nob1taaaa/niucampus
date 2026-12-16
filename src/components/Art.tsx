const objects = ["ride","events","marketplace","materials","food","radar","borrow","creator","gig","lost-found","planner","trivia","crush","qa","lock","meal"];

export default function Art({ name, className = "" }: { name: string; className?: string }) {
  const i = Math.max(0, objects.indexOf(name === "study-groups" ? "materials" : name));
  return <span aria-hidden="true" className={"campus-art " + className}
    style={{backgroundPosition: (i % 4) * 100 / 3 + "% " + Math.floor(i / 4) * 100 / 3 + "%"}} />;
}
