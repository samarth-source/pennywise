"use client";

import { Info, RotateCcw } from "lucide-react";
import { useMockFinance } from "@/components/providers/mock-finance-provider";
import { Button } from "@/components/ui/button";

export function SessionNoticeBanner() {
  const { hasSessionChanges, resetDemoData } = useMockFinance();

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2 sm:items-center">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 sm:mt-0" />
        <span>
          <strong>Session Preview Mode:</strong> Data uses fictional sample
          entries stored in browser memory for this session and resets on page
          reload.
        </span>
      </div>

      {hasSessionChanges && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={resetDemoData}
          className="h-7 shrink-0 gap-1.5 self-start border-amber-500/40 bg-background/80 text-xs sm:self-auto"
        >
          <RotateCcw className="h-3 w-3" />
          Reset sample data
        </Button>
      )}
    </div>
  );
}
