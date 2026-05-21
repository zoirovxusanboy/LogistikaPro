export type UserRole = "admin" | "dispatcher" | "courier" | "customer";

export type CourierStatus =
  | "pending_review"
  | "interview_scheduled"
  | "approved"
  | "rejected"
  | "suspended";

export type CourierAvailability = "offline" | "online" | "busy";

export type OrderStatus =
  | "draft"
  | "pending_payment"
  | "pending"
  | "assigned"
  | "picked_up"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export type OrderEventType =
  | "created"
  | "assigned"
  | "picked_up"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled"
  | "dispatcher_note"
  | "customer_data_fix_requested"
  | "customer_data_fixed"
  | "location_update";

export interface UserPublic {
  id: number;
  email: string;
  first_name: string;
  last_name: string | null;
  phone_number: string | null;
  role: UserRole;
  is_active: boolean;
  is_email_verified: boolean;
  avatar_url: string | null;
  created_at: string;
}

export interface CourierProfilePublic {
  id: number;
  user_id: number;
  licence_number: string | null;
  licence_photo_url: string | null;
  vehicle_type: string | null;
  vehicle_plate: string | null;
  vehicle_capacity_kg: number | null;
  status: CourierStatus;
  availability: CourierAvailability;
  current_latitude: number | null;
  current_longitude: number | null;
  last_location_at: string | null;
  rating: number;
  total_deliveries: number;
  total_distance_km: number;
  total_earnings: number;
}

export interface CourierWithProfile extends UserPublic {
  courier_profile: CourierProfilePublic | null;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface RouteEstimate {
  distance_km: number;
  duration_min: number;
  total_price: number;
  currency: string;
  geometry: { type: string; coordinates: number[][] } | null;
}

export interface OrderEvent {
  id: number;
  type: OrderEventType;
  message: string | null;
  payload: Record<string, unknown> | null;
  actor_id: number | null;
  created_at: string;
}

export interface OrderPublic {
  id: number;
  code: string;
  title: string;
  description: string | null;
  weight_kg: number;
  status: OrderStatus;
  customer_id: number;
  courier_id: number | null;
  pickup_address: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_address: string;
  dropoff_lat: number;
  dropoff_lng: number;
  receiver_name: string | null;
  receiver_phone: string | null;
  distance_km: number;
  duration_min: number;
  total_price: number;
  route_geometry: { type: string; coordinates: number[][] } | null;
  assigned_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderDetail extends OrderPublic {
  events: OrderEvent[];
}

export interface NearestCourier {
  courier_id: number;
  full_name: string;
  phone_number: string | null;
  vehicle_type: string | null;
  vehicle_plate: string | null;
  rating: number;
  distance_km: number;
  current_lat: number;
  current_lng: number;
  last_location_at: string | null;
  availability: CourierAvailability;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  role: UserRole;
  user_id: number;
  is_email_verified: boolean;
}

export interface RegistrationResponse {
  message: string;
  email: string;
  requires_email_verification: boolean;
  requires_dispatcher_approval: boolean;
}

export interface CourierStatRow {
  courier_id: number;
  courier_name: string;
  email: string;
  phone_number: string | null;
  total_orders: number;
  completed_orders: number;
  total_distance_km: number;
  total_earnings: number;
  rating: number;
  last_active_at: string | null;
}

export interface GlobalStats {
  total_users: number;
  total_customers: number;
  total_couriers: number;
  total_dispatchers: number;
  total_admins: number;
  total_orders: number;
  pending_orders: number;
  in_progress_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_revenue: number;
  total_distance_km: number;
}

export interface StatsResponse {
  summary: GlobalStats;
  couriers: CourierStatRow[];
}

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string | null;
  payload: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export interface CourierStats {
  today_deliveries: number;
  today_earnings: number;
  total_deliveries: number;
  total_distance_km: number;
  total_earnings: number;
  rating: number;
  availability: CourierAvailability;
}
