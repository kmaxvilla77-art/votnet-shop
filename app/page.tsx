import ShopClient from './components/ShopClient';
import { getStorefrontProducts } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { products } = await getStorefrontProducts();
  return <ShopClient initialProducts={products} selarStoreUrl={process.env.NEXT_PUBLIC_SELAR_STORE_URL || ''} />;
}
