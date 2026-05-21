import { api } from "./api";
import type {
  CourierStats,
  CourierWithProfile,
  GeoPoint,
  NearestCourier,
  NotificationItem,
  OrderDetail,
  OrderPublic,
  RegistrationResponse,
  RouteEstimate,
  StatsResponse,
  TokenResponse,
  UserPublic,
  UserRole,
} from "@/types/api";

// --- Auth
export const auth = {
  registerCustomer: (data: {
    email: string;
    first_name: string;
    last_name?: string;
    phone_number?: string;
    password: string;
  }) => api.post<RegistrationResponse>("/auth/register/customer", data),

  registerCourier: (data: {
    email: string;
    first_name: string;
    last_name?: string;
    phone_number: string;
    password: string;
    licence_number: string;
    licence_photo_url: string;
    vehicle_type: string;
    vehicle_plate: string;
    vehicle_capacity_kg?: number;
  }) => api.post<RegistrationResponse>("/auth/register/courier", data),

  verifyEmail: (email: string, code: string) =>
    api.post<{ message: string }>("/auth/verify-email", { email, code }),

  resendCode: (email: string) =>
    api.post<{ message: string }>("/auth/resend-code", { email }),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>("/auth/forgot-password", { email }),

  resetPassword: (email: string, code: string, new_password: string) =>
    api.post<{ message: string }>("/auth/reset-password", { email, code, new_password }),

  changePassword: (current_password: string, new_password: string) =>
    api.post<{ message: string }>("/auth/change-password", { current_password, new_password }),

  login: (email: string, password: string) =>
    api.post<TokenResponse>("/auth/login", { email, password }),

  me: () => api.get<UserPublic>("/auth/me"),

  updateMe: (data: Partial<UserPublic>) =>
    api.patch<UserPublic>("/auth/me", data),
};

// --- Customer
export const customer = {
  estimate: (pickup: GeoPoint, dropoff: GeoPoint, weight_kg: number) =>
    api.post<RouteEstimate>("/customer/route-estimate", { pickup, dropoff, weight_kg }),

  createOrder: (data: {
    title: string;
    description?: string;
    weight_kg: number;
    pickup_address: string;
    pickup: GeoPoint;
    dropoff_address: string;
    dropoff: GeoPoint;
    receiver_name?: string;
    receiver_phone?: string;
  }) => api.post<OrderPublic>("/customer/orders", data),

  listOrders: (status?: string) =>
    api.get<OrderPublic[]>("/customer/orders", status ? { status } : undefined),

  getOrder: (id: number) => api.get<OrderDetail>(`/customer/orders/${id}`),

  cancelOrder: (id: number) => api.post<OrderPublic>(`/customer/orders/${id}/cancel`),

  confirmUpdate: (
    id: number,
    data: {
      code: string;
      receiver_name?: string;
      receiver_phone?: string;
      dropoff_address?: string;
      dropoff_lat?: number;
      dropoff_lng?: number;
    }
  ) => api.post<OrderDetail>(`/customer/orders/${id}/confirm-update`, data),
};

// --- Courier
export const courier = {
  setAvailability: (online: boolean) =>
    api.post<unknown>("/courier/availability", { online }),

  ping: (data: {
    latitude: number;
    longitude: number;
    speed_kmh?: number;
    heading?: number;
    accuracy_m?: number;
    order_id?: number;
  }) => api.post<unknown>("/courier/location", data),

  listActive: () => api.get<OrderPublic[]>("/courier/orders"),
  listHistory: () => api.get<OrderPublic[]>("/courier/orders/history"),
  getOrder: (id: number) => api.get<OrderDetail>(`/courier/orders/${id}`),

  pickup: (id: number) => api.post<OrderPublic>(`/courier/orders/${id}/pickup`),
  start: (id: number) => api.post<OrderPublic>(`/courier/orders/${id}/start`),
  deliver: (id: number) => api.post<OrderPublic>(`/courier/orders/${id}/deliver`),
  complete: (id: number) => api.post<OrderPublic>(`/courier/orders/${id}/complete`),

  escalate: (
    id: number,
    data: {
      note: string;
      suggested_address?: string;
      suggested_receiver_name?: string;
      suggested_receiver_phone?: string;
    }
  ) => api.post<{ message: string }>(`/courier/orders/${id}/escalate`, data),

  myStats: () => api.get<CourierStats>("/courier/me/stats"),
};

// --- Dispatcher
export const dispatcher = {
  pendingCouriers: () => api.get<CourierWithProfile[]>("/dispatcher/couriers/pending"),
  reviewCourier: (
    courierId: number,
    data: { decision: string; interview_notes?: string; interview_called?: boolean }
  ) => api.post<CourierWithProfile>(`/dispatcher/couriers/${courierId}/review`, data),
  listCouriers: (params?: { status?: string; online_only?: boolean }) =>
    api.get<CourierWithProfile[]>("/dispatcher/couriers", params),
  pendingOrders: () => api.get<OrderPublic[]>("/dispatcher/orders/pending"),
  listOrders: (status?: string) =>
    api.get<OrderPublic[]>("/dispatcher/orders", status ? { status } : undefined),
  getOrder: (id: number) => api.get<OrderDetail>(`/dispatcher/orders/${id}`),
  nearestCouriers: (orderId: number, limit = 10) =>
    api.get<NearestCourier[]>(`/dispatcher/orders/${orderId}/nearest-couriers`, { limit }),
  assign: (orderId: number, courierId: number) =>
    api.post<OrderPublic>(`/dispatcher/orders/${orderId}/assign`, { courier_id: courierId }),
};

// --- Admin
export const admin = {
  createStaff: (data: {
    email: string;
    first_name: string;
    last_name?: string;
    phone_number?: string;
    password: string;
    role: UserRole;
  }) => api.post<UserPublic>("/admin/staff", data),
  listUsers: (role?: UserRole) =>
    api.get<UserPublic[]>("/admin/users", role ? { role } : undefined),
  toggleActive: (id: number, is_active: boolean) =>
    api.patch<UserPublic>(`/admin/users/${id}/active?is_active=${is_active}`),
  deleteUser: (id: number) => api.delete<{ message: string }>(`/admin/users/${id}`),
  stats: (period: "today" | "week" | "month" | "all" = "all") =>
    api.get<StatsResponse>("/admin/stats", { period }),
};

// --- Notifications & Push
export const notifications = {
  list: (unread_only = false) =>
    api.get<NotificationItem[]>("/notifications", { unread_only, limit: 50 }),
  markRead: (id: number) => api.post<{ message: string }>(`/notifications/${id}/read`),
  markAllRead: () => api.post<{ message: string }>(`/notifications/read-all`),
  vapidKey: () => api.get<{ public_key: string }>("/push/vapid-key"),
  subscribe: (data: { endpoint: string; p256dh: string; auth: string; user_agent?: string }) =>
    api.post<{ message: string }>("/push/subscribe", data),
  unsubscribe: (endpoint: string) =>
    api.delete<{ message: string }>("/push/subscribe", { endpoint }),
};
