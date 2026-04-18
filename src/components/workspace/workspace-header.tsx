"use client";

import Link from "next/link";
import { ChevronDown, LogIn, Menu, Sparkles, User } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  workspaceAccountInitials,
  workspaceAccountLabel,
} from "@/lib/workspace/account-display";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { WorkspaceSidebarNav } from "@/components/workspace/workspace-sidebar";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export type WorkspaceControlCenter = {
  entityName: string;
  entityType: string;
  programType: string;
  onboardingStage: string;
  riskRating: string;
  progressPercent: number;
};

/** Account menu: guest (workspace shell), signed-in (Supabase), or AG-UI preview (no auth). */
export type WorkspaceHeaderAccount =
  | {
      variant: "guest";
      onSignIn: () => void;
      onSignUp: () => void;
      onForgotPassword: () => void;
    }
  | {
      variant: "signedIn";
      email: string | null;
      displayName: string | null;
      avatarUrl?: string | null;
      onSignOut: () => void;
    }
  | { variant: "preview" };

const menuContentClass =
  "min-w-[13rem] w-max max-w-[min(100vw-1.5rem,18rem)] border-border/80 bg-popover/95 shadow-ds-float backdrop-blur-2xl";

function WorkspaceAccountDropdown({ account }: { account: WorkspaceHeaderAccount }) {
  if (account.variant === "preview") {
    return (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          type="button"
          aria-label="Preview session menu"
          className={cn(
            buttonVariants({ variant: "ghost", size: "default" }),
            "focus-ring-premium gap-2 rounded-full border border-transparent py-1.5 pl-1.5 pr-2.5 transition-[border-color,background-color,box-shadow] duration-200 hover:border-border/80 hover:bg-muted/60",
          )}
        >
          <Avatar className="h-8 w-8 border border-border/80 shadow-[var(--ds-shadow-glow-accent)]">
            <AvatarFallback className="bg-muted/80 text-xs font-semibold text-muted-foreground">
              <User className="h-4 w-4" aria-hidden />
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-sm font-medium text-muted-foreground lg:inline">
            Preview
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/80" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={menuContentClass}>
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              <span className="type-label block">Session</span>
              <span className="text-sm text-foreground">Workspace preview</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                No account — phase presets only.
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (account.variant === "guest") {
    return (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          type="button"
          aria-label="Sign in or create an account"
          className={cn(
            buttonVariants({ variant: "ghost", size: "default" }),
            "focus-ring-premium gap-2 rounded-full border border-transparent py-1.5 pl-1.5 pr-2.5 transition-[border-color,background-color,box-shadow] duration-200 hover:border-border/80 hover:bg-muted/60",
          )}
        >
          <Avatar className="h-8 w-8 border border-dashed border-border/80 bg-muted/35 shadow-[var(--ds-shadow-glow-accent)]">
            <AvatarFallback className="bg-transparent text-muted-foreground">
              <LogIn className="h-4 w-4" aria-hidden />
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-sm font-medium text-muted-foreground lg:inline">
            Sign in
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/80" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={menuContentClass}>
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              <span className="type-label block">Account</span>
              <span className="text-sm text-muted-foreground">Not signed in</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator className="bg-border/80" />
          <DropdownMenuGroup>
            <DropdownMenuItem
              className="text-sm"
              onClick={() => {
                account.onSignIn();
              }}
            >
              Sign in
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-sm"
              onClick={() => {
                account.onSignUp();
              }}
            >
              Create account
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-sm"
              onClick={() => {
                account.onForgotPassword();
              }}
            >
              Forgot password
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const label = workspaceAccountLabel(account.displayName, account.email);
  const initials = workspaceAccountInitials(account.displayName, account.email);
  const hasAvatar =
    typeof account.avatarUrl === "string" &&
    account.avatarUrl.length > 0;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        type="button"
        aria-label={`Account menu for ${label}`}
        className={cn(
          buttonVariants({ variant: "ghost", size: "default" }),
          "focus-ring-premium gap-2 rounded-full border border-transparent py-1.5 pl-1.5 pr-2.5 transition-[border-color,background-color,box-shadow] duration-200 hover:border-border/80 hover:bg-muted/60",
        )}
      >
        <Avatar className="h-8 w-8 border border-border/80 shadow-[var(--ds-shadow-glow-accent)]">
          {hasAvatar ? (
            <AvatarImage src={account.avatarUrl!} alt="" />
          ) : null}
          <AvatarFallback className="bg-primary/25 text-xs font-semibold text-primary-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <span className="hidden max-w-[10rem] truncate text-sm font-medium text-muted-foreground lg:inline">
          {label}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={menuContentClass}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <span className="type-label block">Signed in</span>
            {account.displayName?.trim() ? (
              <span className="text-sm font-medium text-foreground">{account.displayName}</span>
            ) : null}
            {account.email ? (
              <span
                className={cn(
                  "block truncate text-xs text-muted-foreground",
                  account.displayName?.trim() && "mt-0.5",
                )}
                title={account.email}
              >
                {account.email}
              </span>
            ) : null}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="bg-border/80" />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            className="text-sm"
            onClick={() => {
              void account.onSignOut();
            }}
          >
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Single top bar — brand and case context inline. A2UI / center content stay below this chrome.
 */
export function WorkspaceHeader({
  environmentLabel,
  control,
  account,
}: {
  /** Shown as a small env badge when set (omit to hide). */
  environmentLabel?: string | null;
  control: WorkspaceControlCenter;
  account: WorkspaceHeaderAccount;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="nav-shell-workspace relative z-20 flex min-h-0 shrink-0 flex-col"
    >
      <div className="hairline-top absolute top-0 right-0 left-0 opacity-50" />
      <div className="pointer-events-none absolute bottom-0 right-0 left-0 h-px bg-border/40" />

      <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:flex-nowrap md:gap-4 md:px-6 md:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Sheet>
            <SheetTrigger
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "md:hidden",
              )}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[min(100%,320px)] border-border/80 bg-popover/95 p-0 shadow-ds-float backdrop-blur-2xl"
            >
              <div className="border-b border-border/60 bg-muted/30 px-4 py-4">
                <div className="flex items-center gap-2.5 text-sm font-medium tracking-tight">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-muted/50 shadow-[var(--ds-shadow-glow-accent)]">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </span>
                  <div className="leading-tight">
                    <p className="font-semibold">ATLAZ</p>
                    <p className="type-secondary text-[11px] font-medium">Workspace</p>
                  </div>
                </div>
              </div>
              <WorkspaceSidebarNav className="p-3" />
            </SheetContent>
          </Sheet>

          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2 sm:gap-2.5"
          >
            <motion.span
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-border/80 bg-muted/55 shadow-[var(--ds-shadow-glow-accent)] transition-[border-color,box-shadow] duration-300 group-hover:border-primary/35 sm:h-9 sm:w-9"
            >
              <span className="absolute inset-0 rounded-xl bg-primary/12 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <Sparkles className="relative h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />
            </motion.span>
            <div className="min-w-0 leading-tight">
              <p className="text-[13px] font-semibold tracking-tight text-gradient-os sm:text-sm">
                ATLAZ
              </p>
              <p className="type-secondary hidden text-[11px] font-medium sm:block">
                Workspace
              </p>
            </div>
          </Link>

          <span
            className="hidden h-6 w-px bg-border/60 sm:block md:hidden lg:block"
            aria-hidden
          />

          {/* Case context — inline with brand (no default “ATLAZ · …” repeat of the logo) */}
          <div className="hidden min-w-0 flex-1 items-center gap-1.5 md:flex md:max-w-[min(52vw,28rem)] lg:max-w-[min(40vw,32rem)]">
            {control.entityName.trim() ? (
              <>
                <span className="truncate text-sm font-semibold text-foreground/95">
                  {control.entityName}
                </span>
                <span className="text-muted-foreground/80">·</span>
              </>
            ) : null}
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              {control.entityType.trim() ? (
                <Badge
                  variant="outline"
                  className="max-w-[7rem] truncate border-border/80 bg-muted/45 text-[10px] font-semibold uppercase tracking-wide sm:max-w-none sm:text-xs"
                >
                  {control.entityType}
                </Badge>
              ) : null}
              {control.programType.trim() ? (
                <Badge
                  variant="outline"
                  className="inline-flex border-primary/35 bg-primary/14 px-2 py-0.5 text-[11px] font-semibold text-primary shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--primary)_25%,transparent)] sm:text-xs"
                >
                  {control.programType}
                </Badge>
              ) : null}
              {control.onboardingStage.trim() &&
              control.onboardingStage !== "—" ? (
                <Badge
                  variant="outline"
                  className="hidden border-border/70 bg-muted/35 text-[10px] font-medium text-muted-foreground lg:inline-flex lg:text-xs"
                >
                  {control.onboardingStage}
                </Badge>
              ) : null}
              {control.riskRating.trim() && control.riskRating !== "—" ? (
                <Badge
                  variant="outline"
                  className="hidden border-border/70 bg-muted/25 text-[10px] font-medium text-muted-foreground xl:inline-flex xl:text-xs"
                >
                  {control.riskRating}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:gap-3">
          <ThemeToggle />
          {environmentLabel?.trim() ? (
            <Badge
              variant="outline"
              className="hidden border-emerald-500/22 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-100/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] sm:inline-flex sm:text-xs"
            >
              {environmentLabel}
            </Badge>
          ) : null}
          <Badge
            variant="outline"
            className="hidden border-border/80 bg-muted/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_6%,transparent)] lg:inline-flex lg:text-xs"
          >
            Live
          </Badge>

          <WorkspaceAccountDropdown account={account} />
        </div>
      </div>
    </motion.header>
  );
}
