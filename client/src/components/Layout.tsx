import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Play,
  ClipboardCheck,
  Globe,
  Brain,
  Rocket,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/artifacts", label: "Artifacts", icon: Package },
  { href: "/runs", label: "Runs", icon: Play },
  { href: "/reviews", label: "Reviews", icon: ClipboardCheck },
  { href: "/niches", label: "Niches", icon: Globe },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/new-run", label: "New Run", icon: Rocket },
];

function NaitiveLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="NAITIVE logo"
    >
      <rect width="28" height="28" rx="6" fill="hsl(263 70% 58%)" />
      <path
        d="M8 20V8L14 16L20 8V20"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 bg-[hsl(0_0%_6%)] border-r border-[hsl(0_0%_10%)] flex flex-col">
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-[hsl(0_0%_10%)]">
          <NaitiveLogo />
          <span className="text-sm font-semibold text-foreground tracking-tight">NAITIVE</span>
          <span className="text-[10px] text-muted-foreground font-medium ml-auto">Factory</span>
        </div>
        <ScrollArea className="flex-1 py-2">
          <nav className="px-2 space-y-0.5">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? location === "/"
                  : location.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer",
                      isActive
                        ? "bg-primary/15 text-white"
                        : "text-muted-foreground hover:text-foreground hover:bg-[hsl(0_0%_12%)]"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-4 w-4 flex-shrink-0",
                        isActive ? "text-purple-400" : ""
                      )}
                    />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>
        <div className="p-3 border-t border-[hsl(0_0%_10%)]">
          <div className="text-[10px] text-muted-foreground/60 text-center">
            Asset Factory v0.1
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="p-6 max-w-[1400px]">{children}</div>
      </main>
    </div>
  );
}
