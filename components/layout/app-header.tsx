"use client";

import { usePathname } from "next/navigation";
import { IndianRupee, Menu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { getNavItemForPath } from "@/components/layout/nav-config";

interface AppHeaderProps {
  onOpenMobileNav: () => void;
  userSlot: React.ReactNode;
}

export function AppHeader({ onOpenMobileNav, userSlot }: AppHeaderProps) {
  const pathname = usePathname();
  const currentPage = getNavItemForPath(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="h-9 w-9 shrink-0 md:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
            {currentPage.title}
          </h1>
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            {currentPage.description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Badge
          variant="outline"
          className="hidden sm:inline-flex items-center gap-1 border-primary/25 bg-accent/60 px-2.5 py-1 text-xs font-medium text-accent-foreground"
          title="Default currency: Indian Rupee (INR)"
        >
          <IndianRupee className="h-3 w-3 text-primary" aria-hidden="true" />
          <span>INR</span>
        </Badge>

        <ThemeSwitcher />

        {userSlot}
      </div>
    </header>
  );
}
