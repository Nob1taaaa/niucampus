import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { UserRound, LogOut, Home, CalendarDays, ShoppingBag, HelpCircle, BookOpen, MapPin, FileText, UsersRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";

import { Preferences } from "./Preferences";
import NotificationBell from "./NotificationBell";

// Prefetch page chunks on hover for instant navigation
const prefetchMap: Record<string, () => Promise<unknown>> = {
  "/campus": () => import("@/pages/CampusHub"),
  "/crush": () => import("@/pages/SecretCrush"),
  "/you": () => import("@/pages/Account"),
  "/": () => import("@/pages/Index"),
  "/events": () => import("@/pages/Events"),
  "/lost-found": () => import("@/pages/LostFound"),
  "/marketplace": () => import("@/pages/Marketplace"),
  "/qa": () => import("@/pages/QA"),
  "/planner": () => import("@/pages/StudyPlanner"),
  "/materials": () => import("@/pages/StudyMaterials"),
};

const navLinks = [
  { path: "/", label: "Home", icon: Home },
  { path: "/events", label: "Events", icon: CalendarDays },
  { path: "/campus", label: "Campus", icon: MapPin },
  { path: "/marketplace", label: "Bazaar", icon: ShoppingBag },
  { path: "/qa", label: "Q&A", icon: HelpCircle },
  { path: "/planner", label: "Planner", icon: BookOpen },
  { path: "/materials", label: "Study", icon: FileText },
  { path: "/crush", label: "Connect", icon: UsersRound },
  { path: "/you", label: "You", icon: UserRound },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-30 border-b border-border/40 bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button onClick={() => navigate("/")} className="flex shrink-0 items-center gap-2 text-lg font-black tracking-tight">
          <span className="brand-initial">N<sup>★</sup></span><span className="border-l pl-2">NIU Campus</span>
        </button>
        {/* Desktop nav links */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                onMouseEnter={() => prefetchMap[link.path]?.().catch(()=>undefined)}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-1.5 xl:px-3 py-2 text-xs font-medium transition-all duration-200 ${
                  active
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                }`}
              >
                <Icon className="hidden xl:block h-3.5 w-3.5" />
                {link.label}
                {active && (
                  <span className="absolute -bottom-[13px] left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-1.5">
          <Preferences/>
          {user ? (
            <>
              <NotificationBell userId={user.id} />
              <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent-foreground text-[0.65rem] font-bold text-primary-foreground xl:flex ring-2 ring-primary/20">
                {user.email?.charAt(0).toUpperCase()}
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive transition-colors"
                onClick={handleSignOut}
                title="Sign out"
              >
                <LogOut className=" h-3.5 w-3.5" />
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => navigate("/auth")}
              className="text-xs h-8 px-4 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
            >
              Sign In
            </Button>
          )}

          {/* Mobile menu toggle removed — using bottom nav instead */}
        </div>
      </div>

      {/* Mobile menu - hidden since we have bottom nav */}
    </header>
  );
};

export default Navbar;
