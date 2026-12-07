"use client";

import { useEffect, useState } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar, SidebarNavLinks } from "@/components/layout/app-sidebar";
import { PennyWiseLogo } from "@/components/layout/pennywise-logo";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const SIDEBAR_STORAGE_KEY = "pennywise.sidebar.collapsed";

interface AppShellProps {
  children: React.ReactNode;
  userSlot: React.ReactNode;
}

export function AppShell({ children, userSlot }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "true") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  return (
    <div className="flex min-h-screen w-full bg-background overflow-x-hidden">
      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-72 flex-col p-0">
          <SheetHeader className="px-5 py-4">
            <SheetTitle className="sr-only">PennyWise Navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Navigate between PennyWise personal finance sections
            </SheetDescription>
            <PennyWiseLogo onClick={() => setMobileOpen(false)} />
          </SheetHeader>
          <Separator />
          <div className="flex-1 overflow-y-auto py-4">
            <SidebarNavLinks onNavigate={() => setMobileOpen(false)} />
          </div>
          <Separator />
          <div className="px-5 py-3 text-xs text-muted-foreground">
            Default currency: INR (₹)
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          onOpenMobileNav={() => setMobileOpen(true)}
          userSlot={userSlot}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
