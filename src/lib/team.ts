import type { Tone } from "@/components/ui/Badge";

export type EmployeeStatus = "ACTIVE" | "ON_LEAVE" | "SUSPENDED" | "PENDING";

export interface Employee {
  id: string; fullName: string; email: string; phone: string | null; role: string; status: EmployeeStatus;
  permissions: string[]; createdAt: string; store: { id: string; name: string } | null;
}
export interface EmployeeDetail extends Employee {
  lastLoginAt: string | null; activity: { id: string; action: string; createdAt: string }[];
}
export interface TeamStats { total: number; active: number; onLeave: number; suspended: number; pendingInvites: number }
export interface Invitation { id: string; email: string; fullName: string | null; role: string; storeId: string; expiresAt: string; createdAt: string }
export interface StoreOption { id: string; name: string; isMain: boolean }
export interface Catalogue { groups: Record<string, string[]>; roleDefaults: Record<string, string[]> }

export const ASSIGNABLE_ROLES = ["ADMIN", "MANAGER", "CASHIER", "SALES_REP", "STOREKEEPER", "PHARMACIST"] as const;

export const ROLE_META: Record<string, { label: string; tone: Tone }> = {
  OWNER: { label: "Owner", tone: "purple" },
  ADMIN: { label: "Admin", tone: "purple" },
  MANAGER: { label: "Manager", tone: "blue" },
  CASHIER: { label: "Cashier", tone: "blue" },
  SALES_REP: { label: "Sales Rep", tone: "blue" },
  STOREKEEPER: { label: "Storekeeper", tone: "amber" },
  PHARMACIST: { label: "Pharmacist", tone: "green" },
};

export const EMPLOYEE_STATUS: Record<EmployeeStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "green" },
  ON_LEAVE: { label: "On Leave", tone: "amber" },
  SUSPENDED: { label: "Suspended", tone: "red" },
  PENDING: { label: "Pending", tone: "gray" },
};

export const PERMISSION_LABELS: Record<string, string> = {
  "dashboard.view": "View Dashboard", "reports.view": "View Reports",
  "sales.create": "Create Sales", "sales.discount": "Apply Discounts", "sales.refund": "Process Refunds", "sales.viewAll": "View All Sales",
  "inventory.view": "View Products", "inventory.update": "Add & Edit Products / Update Stock", "inventory.receive": "Receive Stock", "inventory.delete": "Delete Products",
  "suppliers.manage": "Manage Suppliers", "purchaseOrders.create": "Create Purchase Orders",
  "customers.view": "View Customers", "customers.register": "Register Customers", "customers.delete": "Delete Customers",
  "employees.manage": "Manage Employees", "stores.manage": "Manage Stores", "settings.manage": "Manage Settings", "billing.manage": "Manage Billing",
  "ai.use": "Use AI Assistant",
  "ai.viewSales": "View Sales Insights",
  "ai.viewFinancials": "View Financial Insights",
};

export const ACTION_LABELS: Record<string, string> = {
  "product.create": "Added a product", "product.delete": "Deleted a product", "stock.adjust": "Adjusted stock",
  "purchaseOrder.create": "Created a purchase order", "purchaseOrder.delivered": "Received a purchase order",
  "purchaseOrder.cancelled": "Cancelled a purchase order", "employee.update": "Updated an employee",
};

export const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
export const initials = (name: string) => name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
