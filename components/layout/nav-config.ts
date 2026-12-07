import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  PiggyBank,
  Repeat,
  Settings,
  Tags,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

export const APP_NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    description: "Balances, cashflow, and monthly budget health",
  },
  {
    title: "Transactions",
    href: "/transactions",
    icon: ArrowLeftRight,
    description: "Track income, expenses, and category tags",
  },
  {
    title: "Budgets",
    href: "/budgets",
    icon: PiggyBank,
    description: "Monthly category limits and spend alerts",
  },
  {
    title: "Categories",
    href: "/categories",
    icon: Tags,
    description: "Manage income and expense categories",
  },
  {
    title: "Recurring",
    href: "/recurring",
    icon: Repeat,
    description: "Automated salary, bills, and subscriptions",
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
    description: "Spending trends and CSV exports",
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    description: "Account profile and INR preferences",
  },
];

export function getNavItemForPath(pathname: string): NavItem {
  const matched = APP_NAV_ITEMS.find(
    (item) =>
      pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return matched ?? APP_NAV_ITEMS[0];
}
