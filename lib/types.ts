export type Product = {
  id: string;
  title: string;
  description: string;
  whats_inside: string[];
  category: string;
  price: number;
  currency: 'USD' | 'NGN';
  old_price: number | null;
  badge: string | null;
  rating: number | null;
  reviews: number | null;
  image_url: string | null;
  selar_url: string | null;
  visible: boolean;
  sort_order?: number;
  color?: string;
  cover?: string | null;  // pastel cover background
  book?: string | null;   // mockup book colour
  ink?: string | null;    // mockup text colour
  art?: string | null;    // 'book' | 'phone' | 'stack' | 'checklist'
};

export type Sale = {
  id: string;
  product_id: string | null;
  product_title: string;
  category: string | null;
  amount: number;
  currency: 'USD' | 'NGN';
  sale_date: string;
  buyer_email: string | null;
  notes: string | null;
  created_at?: string;
};

export const CATEGORIES = ['Beauty', 'Style', 'Wellness', 'Business', 'AI Tools', 'eBooks', 'Templates', 'Services'];

export function money(amount: number, currency: string) {
  const n = Number(amount || 0);
  if (currency === 'NGN') return '₦' + n.toLocaleString('en-NG', { maximumFractionDigits: 0 });
  return '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
}
