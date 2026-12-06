import { CircleDollarSign, Clapperboard, History, Home, MessageSquareText, Settings, TrendingUp, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/trending", label: "Trending", icon: TrendingUp },
  { href: "/shorts", label: "Shorts", icon: Clapperboard },
  { href: "/history", label: "History", icon: History },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/earn-money", label: "Earn Money", icon: CircleDollarSign },
  { href: "/feedback", label: "Send Feedback", icon: MessageSquareText },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
