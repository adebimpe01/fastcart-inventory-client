import type { Tone } from "@/components/ui/Badge";

export type CustomerStatus = "new" | "active" | "inactive";
export interface Customer {
  id: string; fullName: string; phone: string | null; email: string | null; createdAt: string;
  totalSpent: number; orderCount: number; lastPurchase: string | null; status: CustomerStatus;
}
export interface CustomerDetail {
  id: string; fullName: string; phone: string | null; email: string | null; createdAt: string;
  totalSpent: number; orderCount: number;
  sales: { id: string; total: number; discount: number; createdAt: string; store: string; cashier: string; itemCount: number }[];
}
export interface CustomerStats { total: number; active: number; newThisMonth: number }

export const CUSTOMER_STATUS: Record<CustomerStatus, { label: string; tone: Tone }> = {
  new: { label: "New", tone: "blue" },
  active: { label: "Active", tone: "green" },
  inactive: { label: "Inactive", tone: "gray" },
};
