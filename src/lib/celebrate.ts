import confetti from "canvas-confetti";
export default function celebrate(options: Parameters<typeof confetti>[0]) {
  if (document.documentElement.classList.contains("calm")) return;
  return confetti({...options, disableForReducedMotion:true});
}
