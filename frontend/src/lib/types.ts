export type DayHours = { open: string; close: string; closed: boolean };
export type OpeningHours = Record<string, DayHours>;
export type ContactVisibility = { show_phone: boolean; show_whatsapp: boolean; show_email: boolean; show_address: boolean };
export type Theme = "classic" | "modern" | "bold";
export type DisplayStyle = "grid" | "list";

export type ShopSettings = {
  theme: Theme;
  primary_color: string;
  secondary_color: string;
  product_display_style: DisplayStyle;
  opening_hours: OpeningHours;
  contact_visibility: ContactVisibility;
  can_publish_products: boolean;
  status: "active" | "inactive";
};

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export type Product = {
  id: number;
  name: string;
  category: string;
  description: string | null;
  image_url: string | null;
  price: number;
  unit: string;
  quantity: number;
  available: boolean;
  published: boolean;
  stock_status: StockStatus;
  updated_at: string | null;
  shop?: { slug: string; name: string; city: string; primary_color: string; logo_url: string | null };
  shop_id?: number;
  shop_name?: string;
  compare_shops?: number;
  is_lowest?: boolean;
};

export type Review = {
  id: number;
  customer_name: string;
  rating: number;
  comment: string | null;
  product_name: string | null;
  created_at: string;
  status?: "pending" | "approved" | "hidden";
  shop_id?: number;
  shop_name?: string;
  shop_slug?: string;
};

export type PublicShop = {
  shop_code: string;
  slug: string;
  name: string;
  category: string;
  logo_url: string | null;
  banner_url: string | null;
  description: string | null;
  owner_name: string;
  city: string;
  district: string;
  state: string;
  address: string | null;
  pin_code: string | null;
  maps_url: string | null;
  maps_embed_url: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  theme: Theme;
  primary_color: string;
  secondary_color: string;
  product_display_style: DisplayStyle;
  opening_hours: OpeningHours;
  avg_rating: number;
  review_count: number;
  product_count?: number;
};

export type PublicShopDetail = PublicShop & {
  rating_distribution: Record<string, number>;
  products: Product[];
  reviews: Review[];
};

export type AdminShop = {
  id: number;
  shop_code: string;
  slug: string;
  name: string;
  owner_name: string;
  category: string;
  logo_url: string | null;
  banner_url: string | null;
  description: string | null;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  address: string;
  city: string;
  district: string;
  state: string;
  pin_code: string;
  maps_url: string | null;
  theme: Theme;
  primary_color: string;
  secondary_color: string;
  product_display_style: DisplayStyle;
  opening_hours: OpeningHours;
  contact_visibility: ContactVisibility;
  status: "active" | "inactive";
  can_publish_products: boolean;
  template_id: number | null;
  created_at: string;
  public_url: string;
  seller: { id: number; username: string; login_enabled: boolean } | null;
  avg_rating: number;
  review_count: number;
  product_count: number | null;
};

export type Template = {
  id: number;
  name: string;
  category: string;
  description: string | null;
  settings: ShopSettings;
  shops_using?: number;
};

export type Seller = {
  id: number;
  username: string;
  login_enabled: boolean;
  shop: { id: number; name: string; shop_code: string; status: string } | null;
  last_login: string | null;
};

export type User = {
  id: number;
  username: string;
  role: "admin" | "seller";
  shop: { id: number; name: string; slug: string; primary_color: string } | null;
};

export type Feedback = { id: number; name: string; contact: string | null; message: string; rating: number | null; created_at: string };

export type Overview = {
  shops: { total: number; active: number; inactive: number };
  sellers: number;
  products: { total: number; published: number; out_of_stock: number };
  reviews: { total: number; pending: number; approved: number; hidden: number };
  feedback: number;
  templates: number;
  avg_rating: number;
  categories: { category: string; shops: number }[];
  top_shops: { id: number; name: string; slug: string; avg_rating: number; review_count: number }[];
  recent_reviews: Review[];
};
