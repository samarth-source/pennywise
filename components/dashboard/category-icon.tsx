import {
  Briefcase,
  Car,
  CircleDot,
  HeartPulse,
  Home,
  Laptop,
  Repeat,
  ShoppingCart,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  laptop: Laptop,
  "trending-up": TrendingUp,
  home: Home,
  "shopping-cart": ShoppingCart,
  utensils: Utensils,
  zap: Zap,
  car: Car,
  "heart-pulse": HeartPulse,
  repeat: Repeat,
  wallet: Wallet,
};

export function getCategoryIcon(iconName: string): LucideIcon {
  return CATEGORY_ICON_MAP[iconName] ?? CircleDot;
}
