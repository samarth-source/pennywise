"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Calendar,
  IndianRupee,
  Laptop,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format/currency";
import { formatDisplayDate } from "@/lib/format/dates";
import { useMockFinance } from "@/components/providers/mock-finance-provider";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SettingsViewProps {
  user: {
    id: string;
    email: string | null;
    role: string | null;
  };
}

export function SettingsView({ user }: SettingsViewProps) {
  const { snapshot, updatePreferences } = useMockFinance();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Settings
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review your authenticated account details, currency formatting, and
          display preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Card (Live Supabase Auth) */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Authenticated Profile
              </CardTitle>
              <CardDescription>
                Provided by your active Supabase Auth session
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              Live Auth
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Email Address
              </p>
              <p className="font-medium text-foreground">
                {user.email ?? "Not available"}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Account ID
              </p>
              <p className="break-all font-mono text-xs text-muted-foreground">
                {user.id}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Session Role
              </p>
              <p className="text-xs font-medium capitalize text-foreground">
                {user.role ?? "authenticated"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Theme Preference (Persisted in browser via next-themes) */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">Appearance & Theme</CardTitle>
              <CardDescription>
                Choose light, dark, or system-matched theme
              </CardDescription>
            </div>
            <Badge variant="secondary">Saved in Browser</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "system", label: "System", icon: Laptop },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = mounted && theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(opt.id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors",
                      active
                        ? "border-primary bg-accent text-accent-foreground ring-1 ring-primary/30"
                        : "bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Theme preference is stored locally in your browser by{" "}
              <code>next-themes</code>.
            </p>
          </CardContent>
        </Card>

        {/* Currency & Fiscal Preferences (Not persisted to DB yet) */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <IndianRupee
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                Currency & Fiscal Cycle
              </CardTitle>
              <CardDescription>
                INR formatting and monthly budget cycle start day
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            >
              Session Only (Not Persisted)
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Default Currency</Label>
              <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                <span className="font-medium text-foreground">
                  INR (₹ — Indian Rupee)
                </span>
                <span className="tabular-nums text-xs text-muted-foreground">
                  Sample: {formatINR(12500000)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="month-start-day">Fiscal Month Start Day</Label>
              <Select
                value={String(snapshot.preferences.monthStartDay)}
                onValueChange={(val) =>
                  updatePreferences({ monthStartDay: Number(val) })
                }
              >
                <SelectTrigger id="month-start-day">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 5, 10, 15, 20, 25, 28].map((day) => (
                    <SelectItem key={day} value={String(day)}>
                      Day {day} of each month
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Changes here update session preferences only and will persist to
                your Supabase profile in Phase 5.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Date & Formatting Standards */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                Date & Number Display
              </CardTitle>
              <CardDescription>
                Consistent locale formatting across ledgers and exports
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            >
              Read-Only Standard
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
              <span className="text-muted-foreground">Numbering Locale</span>
              <span className="font-medium text-foreground">
                {snapshot.preferences.locale} (Lakhs / Crores)
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
              <span className="text-muted-foreground">Date Display Format</span>
              <span className="font-medium text-foreground">
                {formatDisplayDate("2026-12-07")} (DD MMM YYYY)
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
              <span className="text-muted-foreground">Internal Storage Unit</span>
              <span className="font-medium text-foreground">
                Integer Paise (100 paise = ₹1.00)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
