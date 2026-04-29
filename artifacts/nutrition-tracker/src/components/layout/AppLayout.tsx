import { Link, useLocation } from "wouter";
import { Flame, PlusCircle, BarChart3, Sparkles, UserCircle2, LogOut, Apple } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AppLayoutProps {
  children: React.ReactNode;
  title: string;
}

interface NavItem {
  href: string;
  icon: typeof Flame;
  label: string;
  /** Tailwind text color class for the icon (light + dark friendly) */
  color: string;
  /** Tailwind bg tint for the active icon tile */
  tint: string;
}

const navItems: NavItem[] = [
  { href: "/",         icon: Flame,        label: "Today",    color: "text-orange-500",  tint: "bg-orange-500/10" },
  { href: "/add",      icon: PlusCircle,   label: "Add",      color: "text-emerald-500", tint: "bg-emerald-500/10" },
  { href: "/insights", icon: BarChart3,    label: "Insights", color: "text-violet-500",  tint: "bg-violet-500/10" },
  { href: "/ai",       icon: Sparkles,     label: "AI",       color: "text-sky-500",     tint: "bg-sky-500/10" },
  { href: "/profile",  icon: UserCircle2,  label: "Profile",  color: "text-rose-500",    tint: "bg-rose-500/10" },
];

export function AppLayout({ children, title }: AppLayoutProps) {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    localStorage.removeItem("nutrition_token");
    queryClient.clear();
    setLocation("/login");
  };

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-10 bg-background/85 backdrop-blur-md border-b border-border px-4 h-14 flex items-center justify-between">
        <h1 className="text-base font-semibold tracking-tight text-foreground" data-testid="text-page-title-mobile">
          {title}
        </h1>
        <ThemeToggle />
      </header>

      {/* Desktop Sidebar / Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 bg-card border-t border-border pb-safe md:pb-0 md:relative md:w-60 md:border-t-0 md:border-r md:flex md:flex-col md:bg-sidebar">
        <div className="hidden md:flex items-center gap-2.5 px-5 py-5 border-b border-border">
          <div className="w-7 h-7 rounded-md bg-foreground flex items-center justify-center">
            <Apple className="w-4 h-4 text-background" strokeWidth={2.25} />
          </div>
          <span className="font-semibold text-base tracking-tight text-foreground">Nourish</span>
        </div>

        <div className="flex md:flex-col justify-around md:justify-start px-2 py-2 md:px-3 md:py-3 md:gap-0.5 flex-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex-1 md:flex-none">
                <div
                  className={cn(
                    "group flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2.5 px-2 py-2 md:px-2 md:py-1.5 rounded-md transition-colors",
                    isActive
                      ? "md:bg-accent text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                  )}
                  data-testid={`link-nav-${item.label.toLowerCase()}`}
                >
                  <span
                    className={cn(
                      "inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors",
                      item.tint,
                      item.color,
                    )}
                  >
                    <Icon className="w-4 h-4" strokeWidth={2.25} />
                  </span>
                  <span
                    className={cn(
                      "text-[10px] md:text-sm font-medium leading-none md:leading-normal",
                      isActive ? "text-foreground" : "",
                    )}
                  >
                    {item.label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="hidden md:flex flex-col gap-1 p-3 border-t border-border">
          <ThemeToggle variant="full" />
          <button
            onClick={handleLogout}
            data-testid="button-sign-out"
            className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-0 overflow-y-auto w-full">
        <div className="max-w-5xl mx-auto px-4 md:px-10 py-6 md:py-10">
          <div className="hidden md:flex items-center justify-between mb-8">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground" data-testid="text-page-title">
              {title}
            </h1>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
