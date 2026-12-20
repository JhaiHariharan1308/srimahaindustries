export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: number;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  alt_text: string | null;
  is_primary: number;
  is_360: number;
  sort_order: number;
}

export interface ProductVideo {
  id: number;
  product_id: number | null;
  category_slug: string | null;
  title: string;
  video_type: string;
  video_url: string;
  thumbnail_url: string | null;
  description: string | null;
  duration: string | null;
  is_active: number;
  product_name?: string;
}

export interface Product {
  id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  model: string;
  description: string | null;
  motor_spec: string | null;
  motor_hp: number | null;
  phase: string | null;
  capacity: string | null;
  capacity_numeric: number | null;
  weight: string | null;
  dimensions: string | null;
  chamber_size: string | null;
  jali_size: string | null;
  hopper_capacity: string | null;
  price: number | null;
  gst_rate: number | null;
  gst_included: number;
  in_stock: number;
  is_featured: number;
  is_active: number;
  popularity: number;
  business_types: string[];
  features: string[];
  specs_json: Record<string, string>;
  images: ProductImage[];
  videos?: ProductVideo[];
}

export interface EnquiryCartItem {
  productId: number;
  slug: string;
  name: string;
  model: string;
  motorSpec: string | null;
  capacity: string | null;
  price: number | null;
  gstRate: number | null;
  imageUrl: string;
  quantity: number;
}

export type EnquiryStatus =
  | "New"
  | "Contacted"
  | "Quotation Sent"
  | "Negotiation"
  | "Confirmed"
  | "Completed"
  | "Cancelled";

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  "New",
  "Contacted",
  "Quotation Sent",
  "Negotiation",
  "Confirmed",
  "Completed",
  "Cancelled",
];

export interface EnquiryItemRecord {
  id: number;
  enquiry_id: number;
  product_id: number;
  product_name: string;
  model: string;
  quantity: number;
  unit_price: number | null;
  gst_rate: number | null;
}

export interface EnquiryRecord {
  id: number;
  enquiry_code: string;
  customer_id: number;
  customer_name: string;
  mobile: string;
  whatsapp: string | null;
  business_name: string | null;
  city: string | null;
  status: EnquiryStatus;
  notes: string | null;
  subtotal: number | null;
  gst_total: number | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  items: EnquiryItemRecord[];
}

export type Role = "admin" | "customer";

/** The signed-in person, safe to send to their own browser. */
export interface SessionUser {
  role: Role;
  id: number;
  name: string;
  mobile: string;
  businessName: string;
  city: string;
  mustChangePassword: boolean;
}

/** A customer account as staff see it. */
export interface CustomerAccount {
  id: number;
  name: string;
  mobile: string;
  business_name: string | null;
  city: string | null;
  created_at: string;
  enquiries: number;
}
