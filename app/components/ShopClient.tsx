'use client';
import { useMemo, useState } from 'react';
import type { Product } from '@/lib/types';
import { CATEGORIES, money } from '@/lib/types';

const TUTORIALS = [
  { title: 'Use your planner on your phone', body: 'Download the PDF from Selar after payment, open it in your phone PDF app, and add it to your home screen or favourites. Print only the pages you want to write on.' },
  { title: 'Print your planner at home', body: 'Open the PDF, choose Actual size (100%), and print single-sided for writing space. A4 and US Letter both work.' },
  { title: 'Start a 30-day glow routine', body: 'Pick one morning step and one night step for week one. Add a new step each week instead of changing everything at once — consistency beats intensity.' },
  { title: 'Build your first capsule wardrobe', body: 'Start with colours you already wear, choose 10 core pieces that mix together, then add 3 statement pieces. Photograph outfits that work.' },
];
const POSTS = [
  { title: 'A calmer week starts with one page', body: 'You do not need a perfect system. Plan meals, mornings and top priorities on one page, then let the rest of the week follow that page.' },
  { title: 'Why bundles save you money and time', body: 'A bundle puts matching planners together at one price, one checkout and one download — no hunting through separate files.' },
  { title: 'Small routines, visible glow', body: 'Skin, sleep, water and movement compound. Track just those four for 30 days and compare your week-one and week-four notes.' },
];

function coverColor(p: Product) {
  if (p.color) return p.color;
  const palette = ['#ffd6e0', '#d9d4ff', '#c8f2d4', '#ffe3a3', '#c3d4ff', '#ffc7d9', '#f3e2ff', '#ffe0d1'];
  let h = 0; for (const c of p.title) h = (h * 31 + c.charCodeAt(0)) % palette.length;
  return palette[h];
}

function selarCheckoutUrl(url: string) {
  try {
    const u = new URL(url);
    if ((u.hostname.endsWith('selar.co') || u.hostname.endsWith('selar.com')) && !u.search) u.search = '?quickcheckout=1';
    return u.toString();
  } catch { return url; }
}

export default function ShopClient({ initialProducts, selarStoreUrl }: { initialProducts: Product[]; selarStoreUrl: string }) {
  const [tab, setTab] = useState<'shop' | 'tutorials' | 'blog'>('shop');
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('popular');
  const [cart, setCart] = useState<Product[]>([]);
  const [detail, setDetail] = useState<Product | null>(null);
  const [reader, setReader] = useState<{ title: string; body: string } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [dark, setDark] = useState(false);

  const cats = ['All', ...CATEGORIES];
  const products = useMemo(() => {
    let list = initialProducts.filter(p => p.visible);
    if (cat !== 'All') list = list.filter(p => p.category === cat);
    if (query.trim()) list = list.filter(p => (p.title + ' ' + p.category + ' ' + p.description).toLowerCase().includes(query.toLowerCase()));
    const by: Record<string, (a: Product, b: Product) => number> = {
      popular: (a, b) => (b.reviews || 0) - (a.reviews || 0),
      'price-low': (a, b) => a.price - b.price,
      'price-high': (a, b) => b.price - a.price,
      rated: (a, b) => (b.rating || 0) - (a.rating || 0),
    };
    return [...list].sort(by[sort] || by.popular);
  }, [initialProducts, cat, query, sort]);

  const bundle = initialProducts.find(p => p.badge === 'BUNDLE') || initialProducts[2];
  const totals = useMemo(() => {
    const t: Record<string, number> = {};
    for (const p of cart) t[p.currency] = (t[p.currency] || 0) + p.price;
    return t;
  }, [cart]);

  function add(p: Product) {
    setCart(c => (c.some(x => x.id === p.id) ? c : [...c, p]));
    setCartOpen(true);
  }
  function recordClicks(items: Product[]) {
    try {
      fetch('/api/checkout-click', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: items.map(i => ({ id: i.id, title: i.title })) }), keepalive: true }).catch(() => {});
    } catch {}
  }
  function checkout() {
    if (!cart.length) return;
    recordClicks(cart);
    if (cart.length === 1) {
      const p = cart[0];
      if (p.selar_url) { window.open(selarCheckoutUrl(p.selar_url), '_blank', 'noopener'); return; }
      setNotice('Selar checkout is being connected. Once the owner adds this product\'s Selar link in the admin panel, this button takes you to secure Selar payment and your PDF is delivered automatically.');
      return;
    }
    setCheckoutOpen(true);
  }
  function buyNow(p: Product) {
    recordClicks([p]);
    if (p.selar_url) window.open(selarCheckoutUrl(p.selar_url), '_blank', 'noopener');
    else setNotice('Selar checkout is being connected. Once the owner adds this product\'s Selar link in the admin panel, this button takes you to secure Selar payment and your PDF is delivered automatically.');
  }
  const continueUrl = selarStoreUrl || cart.find(p => p.selar_url)?.selar_url || '';

  return (
    <div className={dark ? 'page dark' : 'page'}>
      <header className="topbar">
        <a className="logo" href="/"><span className="logo-mark">V</span> Votnet Shop</a>
        <nav className="topnav">
          <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>Shop</button>
          <button className={tab === 'tutorials' ? 'on' : ''} onClick={() => setTab('tutorials')}>Tutorials</button>
          <button className={tab === 'blog' ? 'on' : ''} onClick={() => setTab('blog')}>Blog</button>
        </nav>
        <div className="top-actions">
          <button aria-label="Toggle dark mode" className="icon-btn" onClick={() => setDark(d => !d)}>{dark ? '☀' : '☾'}</button>
          <button aria-label="Open cart" className="icon-btn" onClick={() => setCartOpen(true)}>🛒{cart.length > 0 && <span className="cart-count">{cart.length}</span>}</button>
        </div>
      </header>

      <main className="wrap">
        {tab === 'shop' && (<>
          <section className="hero">
            <h1>Planners and guides for a <mark>glowing, organized</mark> life.</h1>
            <p>Beauty routines, style guides and lifestyle planners. Pick one, pay, and start using it on your phone today.</p>
            <div className="chips"><span>✓ Instant download</span><span>✓ One-time price</span><span>✓ Print or read on a phone</span></div>
          </section>

          {bundle && (
            <section className="bundle">
              <div>
                <small>BEST VALUE BUNDLE</small>
                <h2>{bundle.title}</h2>
                <p>Five planners, one bundle, a calmer week by Friday.</p>
                <button className="btn black" onClick={() => add(bundle)}>Add to cart · {money(bundle.price, bundle.currency)}</button>
                {bundle.old_price && <span className="strike light">{money(bundle.old_price, bundle.currency)}</span>}
              </div>
              <div className="bundle-badge">-34%<span>today</span></div>
            </section>
          )}

          <div className="pills">
            {cats.map(c => <button key={c} className={cat === c ? 'pill on' : 'pill'} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <div className="search-row">
            <input aria-label="Search guides" placeholder="Search guides" value={query} onChange={e => setQuery(e.target.value)} />
            <select aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="popular">Most popular</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="rated">Top rated</option>
            </select>
          </div>
          <p className="count">{products.length} product{products.length === 1 ? '' : 's'}</p>

          {products.length === 0 ? (
            <div className="empty"><h3>{cat === 'AI Tools' ? 'AI tools coming soon' : 'Nothing here yet'}</h3><p>New products are added regularly — check back soon.</p></div>
          ) : (
            <section className="grid">
              {products.map(p => (
                <article className="card" key={p.id}>
                  <button className="cover" style={{ background: coverColor(p) }} onClick={() => setDetail(p)} aria-label={p.title}>
                    {p.image_url ? <img src={p.image_url} alt={p.title} /> : (<span className="cover-inner"><small>{p.category.toUpperCase()}</small><strong>{p.title}</strong><em>PDF · Instant download</em></span>)}
                    {p.badge && <span className="badge">{p.badge}</span>}
                  </button>
                  <button className="card-title" onClick={() => setDetail(p)}>{p.title}</button>
                  {p.rating != null && <p className="rating">★ {p.rating.toFixed(1)} {p.reviews != null && <span>({p.reviews})</span>}</p>}
                  <div className="price-row">
                    <span className="price">{money(p.price, p.currency)} {p.old_price && <span className="strike">{money(p.old_price, p.currency)}</span>}</span>
                    <button className="add-btn" aria-label={`Add ${p.title} to cart`} onClick={() => add(p)}>+</button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>)}

        {tab === 'tutorials' && (
          <section><h1 className="section-title">Tutorials</h1><div className="grid">
            {TUTORIALS.map(t => <article className="card text-card" key={t.title}><h3>{t.title}</h3><p>{t.body.slice(0, 90)}…</p><button className="btn black" onClick={() => setReader(t)}>Read</button></article>)}
          </div></section>
        )}
        {tab === 'blog' && (
          <section><h1 className="section-title">Blog</h1><div className="grid">
            {POSTS.map(t => <article className="card text-card" key={t.title}><h3>{t.title}</h3><p>{t.body.slice(0, 90)}…</p><button className="btn black" onClick={() => setReader(t)}>Read</button></article>)}
          </div></section>
        )}

        <footer className="footer">
          <strong>Votnet Shop</strong>
          <p>Secure payment &amp; instant PDF delivery via Selar.</p>
          <p><a href="/admin">Admin</a></p>
          <p>© {new Date().getFullYear()} Votnet Shop</p>
        </footer>
      </main>

      <nav className="bottom-nav">
        <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>🛍<span>Shop</span></button>
        <button className={tab === 'tutorials' ? 'on' : ''} onClick={() => setTab('tutorials')}>🎓<span>Tutorials</span></button>
        <button className={tab === 'blog' ? 'on' : ''} onClick={() => setTab('blog')}>📄<span>Blog</span></button>
      </nav>

      {cartOpen && (
        <div className="overlay" onClick={() => setCartOpen(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>Your cart</h2><button className="icon-btn" onClick={() => setCartOpen(false)}>✕</button></div>
            {cart.length === 0 ? <p>Your cart is empty.</p> : (<>
              {cart.map(p => (
                <div className="cart-item" key={p.id}>
                  <span>{p.title}</span><strong>{money(p.price, p.currency)}</strong>
                  <button aria-label={`Remove ${p.title}`} onClick={() => setCart(c => c.filter(x => x.id !== p.id))}>✕</button>
                </div>
              ))}
              <div className="totals">{Object.entries(totals).map(([cur, amt]) => <p key={cur}>Total ({cur}): <strong>{money(amt, cur)}</strong></p>)}</div>
              <button className="btn black wide" onClick={checkout}>{cart.length > 1 ? 'Checkout all with Selar' : 'Checkout with Selar'}</button>
              {cart.length > 1 && <p className="hint">You will pay once on Selar for everything.</p>}
              <p className="hint">Secure payment &amp; instant PDF delivery via Selar.</p>
            </>)}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="overlay" onClick={() => setCheckoutOpen(false)}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>Checkout with Selar</h2><button className="icon-btn" onClick={() => setCheckoutOpen(false)}>✕</button></div>
            <p>Continue to the Selar store, add these items to your Selar cart, and pay once — Selar delivers everything automatically.</p>
            {cart.map(p => (
              <div className="cart-item" key={p.id}>
                <span>{p.title}</span><strong>{money(p.price, p.currency)}</strong>
                {p.selar_url
                  ? <a className="btn small" href={p.selar_url} target="_blank" rel="noopener noreferrer">Open on Selar</a>
                  : <span className="hint">Link coming soon</span>}
              </div>
            ))}
            <div className="totals">{Object.entries(totals).map(([cur, amt]) => <p key={cur}>Total ({cur}): <strong>{money(amt, cur)}</strong></p>)}</div>
            {continueUrl
              ? <a className="btn black wide center" href={continueUrl} target="_blank" rel="noopener noreferrer">Continue to Selar store</a>
              : <button className="btn black wide" onClick={() => setNotice('Selar checkout is being connected. Once the owner adds the Selar store link, this button takes you to Selar to pay once for everything.')}>Continue to Selar store</button>}
          </aside>
        </div>
      )}

      {detail && (
        <div className="overlay" onClick={() => setDetail(null)}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>{detail.title}</h2><button className="icon-btn" onClick={() => setDetail(null)}>✕</button></div>
            <div className="cover big" style={{ background: coverColor(detail) }}>
              {detail.image_url ? <img src={detail.image_url} alt={detail.title} /> : <span className="cover-inner"><small>{detail.category.toUpperCase()}</small><strong>{detail.title}</strong></span>}
            </div>
            {detail.rating != null && <p className="rating">★ {detail.rating.toFixed(1)} {detail.reviews != null && `(${detail.reviews} reviews)`}</p>}
            <p>{detail.description}</p>
            {detail.whats_inside?.length > 0 && (<><h3>What&apos;s inside</h3><ul>{detail.whats_inside.map((w, i) => <li key={i}>{w}</li>)}</ul></>)}
            <p className="price big-price">{money(detail.price, detail.currency)} {detail.old_price && <span className="strike">{money(detail.old_price, detail.currency)}</span>}</p>
            <div className="row-gap">
              <button className="btn black" onClick={() => { add(detail); setDetail(null); }}>Add to cart</button>
              <button className="btn" onClick={() => buyNow(detail)}>Buy on Selar</button>
            </div>
            <p className="hint">Instant PDF delivery via Selar after payment.</p>
          </aside>
        </div>
      )}

      {reader && (
        <div className="overlay" onClick={() => setReader(null)}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>{reader.title}</h2><button className="icon-btn" onClick={() => setReader(null)}>✕</button></div>
            <p>{reader.body}</p>
          </aside>
        </div>
      )}

      {notice && (
        <div className="overlay" onClick={() => setNotice('')}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>Almost ready</h2><button className="icon-btn" onClick={() => setNotice('')}>✕</button></div>
            <p>{notice}</p>
            <button className="btn black wide" onClick={() => setNotice('')}>Got it</button>
          </aside>
        </div>
      )}
    </div>
  );
}
