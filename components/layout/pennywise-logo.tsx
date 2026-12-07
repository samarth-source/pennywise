import Link from "next/link";
import { cn } from "@/lib/utils";

interface PennyWiseLogoProps {
  collapsed?: boolean;
  href?: string;
  className?: string;
  onClick?: () => void;
}

export function PennyWiseLogo({
  collapsed = false,
  href = "/dashboard",
  className,
  onClick,
}: PennyWiseLogoProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed && "justify-center",
        className,
      )}
      aria-label="PennyWise Home"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm ring-1 ring-amber-400/30">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M7 6.5h10M7 10.5h10M11.5 6.5c2.2 0 3.5 1.1 3.5 3s-1.3 3-3.5 3H8.5l6 5.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span className="text-base font-semibold tracking-tight text-foreground">
            Penny<span className="text-primary">Wise</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Personal Finance
          </span>
        </span>
      )}
    </Link>
  );
}
