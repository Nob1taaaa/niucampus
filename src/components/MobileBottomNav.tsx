import { useNavigate, useLocation } from "react-router-dom";
import { Home, UserRound, Radio, ShoppingBag, UsersRound } from "lucide-react";

const prefetchMap: Record<string, () => Promise<unknown>> = {
  "/": () => import("@/pages/Index"),
  "/crush": () => import("@/pages/SecretCrush"),
  "/you": () => import("@/pages/Account"),
  "/lost-found": () => import("@/pages/LostFound"),
  "/campus": () => import("@/pages/CampusHub"),
  "/marketplace": () => import("@/pages/Marketplace"),
  "/qa": () => import("@/pages/QA"),
  "/materials": () => import("@/pages/StudyMaterials"),
  "/planner": () => import("@/pages/StudyPlanner"),
};

const tabs = [
  { path: "/", label: "Home", icon: Home },
  { path: "/campus", label: "Campus", icon: Radio },
  { path: "/marketplace", label: "Bazaar", icon: ShoppingBag },
  { path: "/crush", label: "Connect", icon: UsersRound },
  { path: "/you", label: "You", icon: UserRound },
];

const MobileBottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/50 bg-background lg:hidden safe-area-bottom">
      <div className="grid grid-cols-5 gap-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const campusPages = ["/materials","/study-groups","/planner","/trivia","/qa","/lost-found","/events"];
          const active = location.pathname === tab.path || (tab.path==="/campus" && campusPages.includes(location.pathname));
          return (
            <button
              key={tab.path} aria-current={active ? "page" : undefined}
              onClick={() => navigate(tab.path)}
              onTouchStart={() => prefetchMap[tab.path]?.().catch(()=>undefined)}
              className={`relative flex flex-col items-center gap-0.5 py-3 min-w-0 text-[11px] sm:text-xs font-medium transition-colors ${
                active
                  ? "text-primary"
                  : "text-muted-foreground active:text-foreground"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} />
              <span className="leading-none truncate w-full text-center">{tab.label}</span>
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
