export interface SellableProduct {
  id: string; name: string; price: number; barcode: string | null; quantity: number; category: string | null;
  daysToExpiry: number | null; expiry: "none" | "ok" | "warning" | "critical" | "expired";
}
export interface CartLine { product: SellableProduct; qty: number }
export interface ReceiptData {
  id: string; receiptNo: string | null; createdAt: string; paymentMethod: string;
  status?: "COMPLETED" | "REFUNDED"; refundedAt?: string | null; refundReason?: string | null;
  business: { name: string; phone: string | null; address: string | null };
  store: string; cashier: string; customer: string | null;
  items: { name: string; quantity: number; unitPrice: number }[];
  subtotal: number; discount: number; total: number;
}
export interface SaleRow {
  id: string; receiptNo: string | null; total: number; paymentMethod: string; createdAt: string;
  status?: "COMPLETED" | "REFUNDED"; refundedAt?: string | null;
  cashier: string; customer: string | null; itemCount: number;
}
export const PAYMENT_LABEL: Record<string, string> = { CASH: "Cash", TRANSFER: "Transfer", CARD: "Card" };
