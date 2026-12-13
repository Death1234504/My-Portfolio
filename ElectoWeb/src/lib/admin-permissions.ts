import type { AdminRole } from "@prisma/client";

export type AdminPermission =
  | "products.manage"
  | "inventory.manage"
  | "orders.manage"
  | "reports.view"
  | "settings.manage"
  | "staff.manage"
  | "returns.manage"
  | "reviews.manage"
  | "content.manage"
  | "coupons.manage"
  | "shipping.manage";

const permissions: Record<AdminRole, AdminPermission[]> = {
  OWNER: [
    "products.manage", "inventory.manage", "orders.manage", "reports.view",
    "settings.manage", "staff.manage", "returns.manage", "reviews.manage",
    "content.manage", "coupons.manage", "shipping.manage",
  ],
  MANAGER: [
    "products.manage", "inventory.manage", "orders.manage", "reports.view",
    "staff.manage", "returns.manage", "reviews.manage", "content.manage",
    "coupons.manage", "shipping.manage",
  ],
  SALES: ["orders.manage", "returns.manage", "reviews.manage"],
  INVENTORY: ["products.manage", "inventory.manage", "shipping.manage"],
  ACCOUNTANT: ["reports.view"],
};

export function hasAdminPermission(
  admin: { role: AdminRole } | null,
  permission: AdminPermission,
): boolean {
  return admin !== null && permissions[admin.role].includes(permission);
}
