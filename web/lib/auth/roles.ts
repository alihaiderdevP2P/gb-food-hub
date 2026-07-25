export const USER_ROLES = [
  "customer",
  "restaurant_owner",
  "restaurant_staff",
  "cashier",
  "admin",
  "super_admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  restaurant_owner: "Restaurant Owner",
  restaurant_staff: "Restaurant Staff",
  cashier: "Cashier",
  admin: "Admin",
  super_admin: "Super Admin",
};

export const STAFF_ROLES = [
  "restaurant_owner",
  "restaurant_staff",
  "cashier",
  "admin",
  "super_admin",
] as const;

export const ADMIN_ROLES = ["admin", "super_admin"] as const;

export function isUserRole(value: string): value is UserRole {
  return USER_ROLES.includes(value as UserRole);
}

export function isStaffRole(role: string | undefined | null): boolean {
  return role != null && STAFF_ROLES.includes(role as (typeof STAFF_ROLES)[number]);
}

export function isAdminRole(role: string | undefined | null): boolean {
  return role != null && ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number]);
}

export function isCustomerRole(role: string | undefined | null): boolean {
  return role === "customer" || role == null;
}
