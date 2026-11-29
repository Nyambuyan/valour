export const STORE_ROUTES = {
  home: "/",
  products: "/products",
  collections: "/collections",
  cart: "/cart",
  checkout: "/checkout",
  account: "/account",
  login: "/login",
} as const;

export const ADMIN_ROUTES = {
  dashboard: "/admin",
  products: "/admin/products",
  orders: "/admin/orders",
  customers: "/admin/customers",
  payments: "/admin/payments",
} as const;

export const API_ROUTES = {
  health: "/api/health",
  adminHealth: "/api/admin/health",
} as const;
