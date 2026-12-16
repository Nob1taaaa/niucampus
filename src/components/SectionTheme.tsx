import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { topics } from "@/lib/discovery";

// Apply to the document so drawers and dialogs inherit the active section.
export default function SectionTheme() {
  const {pathname, search} = useLocation();
  const mode = new URLSearchParams(search).get("tab");
  const section = pathname === "/campus" && mode && Object.prototype.hasOwnProperty.call(topics, mode)
    ? mode : pathname.slice(1) || "home";
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.section = section;
    return () => { delete root.dataset.section; };
  }, [section]);
  return null;
}
