"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { APP_NAV_ITEMS } from "@/components/layout/nav-config";
import { PennyWiseLogo } from "@/components/layout/pennywise-logo";

interface SidebarNavLinksProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNavLinks({
  collapsed = false,
  onNavigate,
}: SidebarNavLinksProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1 px-2.5">
      {APP_NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        const linkElement = (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              collapsed && "justify-center px-2",
              isActive
                ? "bg-accent text-accent-foreground shadow-sm ring-1 ring-primary/20"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground group-hover:text-foreground",
              )}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.title}</span>}
          </Link>
        );

        if (!collapsed) {
          return linkElement;
        }

        return (
          <Tooltip key={item.href} delayDuration={120}>
            <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
            <TooltipContent side="right" className="font-medium">
              {item.title}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function AppSidebar({ collapsed, onToggleCollapse }: AppSidebarProps) {
  return (
    <TooltipProvider>
      <aside
        aria-label="Desktop sidebar"
        className={cn(
          "hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen md:shrink-0 border-r bg-card/75 backdrop-blur-sm transition-[width] duration-200 ease-in-out",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center px-4",
            collapsed ? "justify-center px-2" : "justify-between",
          )}
        >
          <PennyWiseLogo collapsed={collapsed} />
        </div>

        <Separator />

        <div className="flex-1 overflow-y-auto py-4">
          <SidebarNavLinks collapsed={collapsed} />
        </div>

        <Separator />

        <div
          className={cn(
            "p-3 flex items-center",
            collapsed ? "justify-center" : "justify-between gap-2",
          )}
        >
          {!collapsed && (
            <span className="text-xs text-muted-foreground pl-1 truncate">
              INR · Default Ledger
            </span>
          )}
          <Tooltip delayDuration={120}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onToggleCollapse}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!collapsed}
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side={collapsed ? "right" : "top"}>
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}
