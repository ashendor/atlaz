"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Briefcase,
  FileStack,
  LayoutDashboard,
  Network,
  Settings,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { motion } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const platformNav = [
  { href: "/workspace", label: "Command center", icon: LayoutDashboard, defaultActive: true },
  { href: "/workspace", label: "Program onboarding", icon: UserPlus },
  { href: "/workspace", label: "Programs", icon: Briefcase },
  { href: "/workspace", label: "Payables & funding", icon: ArrowLeftRight },
  { href: "/workspace", label: "KYC vault", icon: FileStack },
  { href: "/workspace", label: "Risk & compliance", icon: ShieldCheck },
  { href: "/workspace", label: "Counterparty network", icon: Network },
  { href: "/workspace", label: "Admin", icon: Settings },
] as const;

export function WorkspaceSidebarNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <div className={cn("flex flex-col gap-9", className)}>
      <p className="px-2 text-sm font-bold tracking-wide text-foreground">
        Workspace
      </p>
      <NavList items={platformNav} pathname={pathname} />
      <div className="glass-panel-subtle rounded-2xl border-border/75 p-3.5 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.55)]">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary/90" />
          Buyer–supplier–funder graph
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground/95">
          Anchor buyer, supplier, and funder edges — eligibility, KYC packet, and
          approval packet stay aligned across programs from one desk.
        </p>
      </div>
    </div>
  );
}

export function WorkspaceSidebar() {
  // Left rail: fills main row height; overflow only inside ScrollArea.
  return (
    <motion.aside
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="surface-sidebar relative hidden h-full min-h-0 w-[272px] shrink-0 flex-col overflow-hidden md:flex"
    >
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-0 w-px bg-border/50"
        aria-hidden
      />
      <ScrollArea className="min-h-0 flex-1 px-2.5 pt-5 pb-6">
        <WorkspaceSidebarNav />
      </ScrollArea>
    </motion.aside>
  );
}

function NavList({
  items,
  pathname,
}: {
  items: readonly {
    href: string;
    label: string;
    icon: React.ElementType;
    defaultActive?: boolean;
  }[];
  pathname: string | null;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, idx) => {
        const active =
          pathname === item.href && Boolean(item.defaultActive);
        const Icon = item.icon;
        return (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.03, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link
              href={item.href}
              className={cn(
                "nav-item-surface group/nav relative flex items-center gap-3 rounded-full px-3 py-3 text-sm focus-visible:outline-none",
                active
                  ? "bg-white/[0.08] text-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-md"
                  : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
                "focus-ring-premium",
              )}
            >
              <span
                className={cn(
                  "absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full transition-opacity duration-200",
                  active
                    ? "bg-primary opacity-100"
                    : "opacity-0 group-hover/nav:opacity-40",
                )}
              />
              <Icon
                className={cn(
                  "relative h-[18px] w-[18px] shrink-0 transition-[color,transform] duration-200",
                  active
                    ? "text-primary"
                    : "text-muted-foreground/80 group-hover/nav:text-foreground/90",
                )}
              />
              <span className="relative truncate font-medium tracking-[-0.01em]">
                {item.label}
              </span>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
