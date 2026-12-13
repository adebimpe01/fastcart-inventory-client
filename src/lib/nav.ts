import { BarChart3, Crown, LayoutDashboard, Package, Settings, ShieldCheck, ShoppingCart, Store, Truck, Users, Sparkles, LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  anyOf?: string[]; // user needs at least one of these permissions (owner always passes)
}

export const NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Point of Sale", href: "/pos", icon: ShoppingCart, anyOf: ["sales.create"] },
  { label: "Inventory", href: "/inventory", icon: Package, anyOf: ["inventory.view"] },
  { label: "Restock & Suppliers", href: "/restock", icon: Truck, anyOf: ["suppliers.manage", "purchaseOrders.create"] },
  { label: "Customers", href: "/customers", icon: Users, anyOf: ["customers.view"] },
  { label: "Employees", href: "/employees", icon: ShieldCheck, anyOf: ["employees.manage"] },
  { label: "Reports", href: "/reports", icon: BarChart3, anyOf: ["reports.view"] },
  { label: "AI Assistant", href: "/ai-assistant", icon: Sparkles, anyOf: ["ai.use"] },
  { label: "Manage Stores", href: "/stores", icon: Store, anyOf: ["stores.manage"] },
  { label: "Subscriptions", href: "/subscriptions", icon: Crown, anyOf: ["billing.manage"] },
  // Everyone can open Settings (own profile + password); business settings inside need settings.manage.
  { label: "Settings", href: "/settings", icon: Settings },
];

export const canSee = (item: NavItem, role: string, perms: string[]) =>
  !item.anyOf || role === "OWNER" || item.anyOf.some((p) => perms.includes(p));
