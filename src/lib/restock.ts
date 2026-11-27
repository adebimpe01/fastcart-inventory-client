import type { Tone } from "@/components/ui/Badge";

export type PoStatus = "PENDING" | "DELIVERED" | "CANCELLED";

export interface OrderRow {
  id: string; number: string; supplier: string; status: PoStatus; total: number;
  itemCount: number; createdAt: string; expectedAt: string | null;
}
export interface SupplierRow {
  id: string; name: string; phone: string | null; email: string | null; address: string | null; orderCount: number;
}
export interface OrderDetail {
  id: string; number: string; status: PoStatus; total: number; notes: string | null;
  createdAt: string; expectedAt: string | null; store: string;
  supplier: { id: string; name: string; phone: string | null; email: string | null };
  items: { id: string; productId: string; name: string; quantity: number; unitCost: number }[];
}
export interface RestockStats { pending: number; monthTotal: number; suppliers: number }

export const PO_STATUS: Record<PoStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "amber" },
  DELIVERED: { label: "Delivered", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "red" },
};
