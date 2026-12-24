'use client';
import { useMemo, useState } from 'react';
import type { Product } from '@/lib/types';
import { money } from '@/lib/types';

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

/* Storefront pills, matching the app design. Any extra category an admin
   adds products under is appended so those products stay reachable. */
const SHOP_CATEGORIES = ['Beauty', 'Style', 'Wellness', 'Business', 'AI Tools'];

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

/* Inline icons (no emoji), stroke style matching the app design. */
const I = {
  moon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>),
  sun: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>),
  bag: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8h15l-1.5 12.5a2 2 0 0 1-2 1.5h-11a2 2 0 0 1-2-1.5L3 8h3Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></svg>),
  cart: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1.6" /><circle cx="19" cy="21" r="1.6" /><path d="M2.5 3h2l2.6 12.5a2 2 0 0 0 2 1.5h8.7a2 2 0 0 0 2-1.6L21.5 7H6" /></svg>),
  search: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>),
  star: (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3-1.1-6.4L.4 9.4l6.5-.9L12 2.6Z" /></svg>),
  play: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="4" /><path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none" /></svg>),
  doc: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>),
  check: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11" /></svg>),
  x: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>),
  bolt: (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z" /></svg>),
};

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

  const cats = useMemo(() => {
    const extras = [...new Set(initialProducts.filter(p => p.visible).map(p => p.category))]
      .filter(c => c && !SHOP_CATEGORIES.includes(c));
    return ['All', ...SHOP_CATEGORIES, ...extras];
  }, [initialProducts]);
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
  const bundleOff = bundle?.old_price && bundle.old_price > bundle.price
    ? Math.round((1 - bundle.price / bundle.old_price) * 100) : null;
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
  const inCart = (p: Product) => cart.some(x => x.id === p.id);

  return (
    <div className={dark ? 'page dark' : 'page'}>
      <div className="app-shell">
        <header className="topbar">
          <a className="logo" href="/"><span className="logo-mark">V</span> Votnet Shop</a>
          <div className="top-actions">
            <button aria-label="Toggle dark mode" className="icon-btn" onClick={() => setDark(d => !d)}>{dark ? I.sun : I.moon}</button>
            <button aria-label="Open cart" className="icon-btn" onClick={() => setCartOpen(true)}>{I.cart}{cart.length > 0 && <span className="cart-count">{cart.length}</span>}</button>
          </div>
        </header>

        <main className="wrap">
          {tab === 'shop' && (<>
            <section className="hero">
              <h1>Planners and guides for a <mark>glowing, organized</mark> life.</h1>
              <p>Beauty routines, style guides and lifestyle planners. Pick one, pay, and start using it on your phone today.</p>
              <div className="chips">
                <span>{I.bolt} Instant download</span>
                <span>{I.check} One-time price</span>
                <span>{I.doc} Print or read on a phone</span>
              </div>
            </section>

            {bundle && (
              <section className="bundle">
                <div className="bundle-copy">
                  <small>BEST VALUE BUNDLE</small>
                  <h2>{bundle.title}</h2>
                  <p>Five planners, one bundle, a calmer week by Friday.</p>
                  <div className="bundle-price">
                    <button className="btn black" onClick={() => add(bundle)}>Add to cart · {money(bundle.price, bundle.currency)}</button>
                    {bundle.old_price && <span className="strike light">{money(bundle.old_price, bundle.currency)}</span>}
                  </div>
                </div>
                {bundleOff != null && <div className="bundle-badge">-{bundleOff}%<span>today</span></div>}
              </section>
            )}

            <div className="pills" role="tablist" aria-label="Categories">
              {cats.map(c => <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'pill on' : 'pill'} onClick={() => setCat(c)}>{c}</button>)}
            </div>
            <div className="search-row">
              <label className="search-box">
                {I.search}
                <input aria-label="Search guides" placeholder="Search guides" value={query} onChange={e => setQuery(e.target.value)} />
              </label>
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
                    {p.rating != null && <p className="rating">{I.star} {p.rating.toFixed(1)} {p.reviews != null && <span>({p.reviews})</span>}</p>}
                    <button className="card-title" onClick={() => setDetail(p)}>{p.title}</button>
                    <div className="price-row">
                      <span className="price">{money(p.price, p.currency)} {p.old_price && <span className="strike">{money(p.old_price, p.currency)}</span>}</span>
                      <button className={inCart(p) ? 'add-btn in-cart' : 'add-btn'} aria-label={inCart(p) ? `${p.title} is in your cart` : `Add ${p.title} to cart`} onClick={() => add(p)}>{inCart(p) ? I.check : '+'}</button>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>)}

          {tab === 'tutorials' && (
            <section><h1 className="section-title">Tutorials</h1><p className="section-sub">Get the most from every download.</p><div className="list">
              {TUTORIALS.map((t, i) => (
                <article className="list-card" key={t.title}>
                  <span className="list-tile" style={{ background: ['#ffd6e0', '#d9d4ff', '#c8f2d4', '#ffe3a3'][i % 4] }}>{I.play}</span>
                  <div className="list-copy"><h3>{t.title}</h3><p>{t.body.slice(0, 90)}…</p></div>
                  <button className="btn black small" onClick={() => setReader(t)}>Read</button>
                </article>
              ))}
            </div></section>
          )}
          {tab === 'blog' && (
            <section><h1 className="section-title">Blog</h1><p className="section-sub">Small routines, calmer weeks.</p><div className="list">
              {POSTS.map((t, i) => (
                <article className="list-card" key={t.title}>
                  <span className="list-tile" style={{ background: ['#ffe3a3', '#c3d4ff', '#ffc7d9'][i % 3] }}>{I.doc}</span>
                  <div className="list-copy"><h3>{t.title}</h3><p>{t.body.slice(0, 90)}…</p></div>
                  <button className="btn black small" onClick={() => setReader(t)}>Read</button>
                </article>
              ))}
            </div></section>
          )}

          <footer className="footer">
            <strong><span className="logo-mark small-mark">V</span> Votnet Shop</strong>
            <p>Secure payment &amp; instant PDF delivery via Selar.</p>
            <p><a href="/admin">Admin</a></p>
            <p>© {new Date().getFullYear()} Votnet Shop</p>
          </footer>
        </main>

        <nav className="bottom-nav" aria-label="Main">
          <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>{I.bag}<span>Shop</span></button>
          <button className={tab === 'tutorials' ? 'on' : ''} onClick={() => setTab('tutorials')}>{I.play}<span>Tutorials</span></button>
          <button className={tab === 'blog' ? 'on' : ''} onClick={() => setTab('blog')}>{I.doc}<span>Blog</span></button>
        </nav>
      </div>

      {cartOpen && (
        <div className="overlay" onClick={() => setCartOpen(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>Your cart</h2><button className="icon-btn" aria-label="Close cart" onClick={() => setCartOpen(false)}>{I.x}</button></div>
            {cart.length === 0 ? <p className="empty-cart">Your cart is empty.<br />Tap + on any guide to add it.</p> : (<>
              {cart.map(p => (
                <div className="cart-item" key={p.id}>
                  <span className="cart-thumb" style={{ background: coverColor(p) }}>{p.image_url ? <img src={p.image_url} alt="" /> : <strong>{p.title.slice(0, 1)}</strong>}</span>
                  <span className="cart-name">{p.title}<small>{p.category} · PDF</small></span>
                  <strong>{money(p.price, p.currency)}</strong>
                  <button aria-label={`Remove ${p.title}`} onClick={() => setCart(c => c.filter(x => x.id !== p.id))}>{I.x}</button>
                </div>
              ))}
              <div className="totals">{Object.entries(totals).map(([cur, amt]) => <p key={cur}><span>Total ({cur})</span><strong>{money(amt, cur)}</strong></p>)}</div>
              <button className="btn black wide checkout-btn" onClick={checkout}>{cart.length > 1 ? 'Checkout all with Selar' : 'Checkout with Selar'}</button>
              {cart.length > 1 && <p className="hint center">You will pay once on Selar for everything.</p>}
              <p className="hint center">Secure payment &amp; instant PDF delivery via Selar.</p>
            </>)}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="overlay" onClick={() => setCheckoutOpen(false)}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>Checkout with Selar</h2><button className="icon-btn" aria-label="Close" onClick={() => setCheckoutOpen(false)}>{I.x}</button></div>
            <p>Continue to the Selar store, add these items to your Selar cart, and pay once — Selar delivers everything automatically.</p>
            {cart.map(p => (
              <div className="cart-item" key={p.id}>
                <span className="cart-thumb" style={{ background: coverColor(p) }}>{p.image_url ? <img src={p.image_url} alt="" /> : <strong>{p.title.slice(0, 1)}</strong>}</span>
                <span className="cart-name">{p.title}</span>
                <strong>{money(p.price, p.currency)}</strong>
                {p.selar_url
                  ? <a className="btn small" href={p.selar_url} target="_blank" rel="noopener noreferrer">Open on Selar</a>
                  : <span className="hint">Link coming soon</span>}
              </div>
            ))}
            <div className="totals">{Object.entries(totals).map(([cur, amt]) => <p key={cur}><span>Total ({cur})</span><strong>{money(amt, cur)}</strong></p>)}</div>
            {continueUrl
              ? <a className="btn black wide center checkout-btn" href={continueUrl} target="_blank" rel="noopener noreferrer">Continue to Selar store</a>
              : <button className="btn black wide checkout-btn" onClick={() => setNotice('Selar checkout is being connected. Once the owner adds the Selar store link, this button takes you to Selar to pay once for everything.')}>Continue to Selar store</button>}
          </aside>
        </div>
      )}

      {detail && (
        <div className="overlay" onClick={() => setDetail(null)}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>{detail.title}</h2><button className="icon-btn" aria-label="Close" onClick={() => setDetail(null)}>{I.x}</button></div>
            <div className="cover big" style={{ background: coverColor(detail) }}>
              {detail.image_url ? <img src={detail.image_url} alt={detail.title} /> : <span className="cover-inner"><small>{detail.category.toUpperCase()}</small><strong>{detail.title}</strong><em>PDF · Instant download</em></span>}
              {detail.badge && <span className="badge">{detail.badge}</span>}
            </div>
            <div className="chips detail-chips"><span>{I.bolt} Instant download</span><span>{I.check} One-time price</span></div>
            {detail.rating != null && <p className="rating">{I.star} {detail.rating.toFixed(1)} {detail.reviews != null && <span>({detail.reviews} reviews)</span>}</p>}
            <p className="detail-desc">{detail.description}</p>
            {detail.whats_inside?.length > 0 && (<><h3>What&apos;s inside</h3><ul className="inside-list">{detail.whats_inside.map((w, i) => <li key={i}>{I.check}<span>{w}</span></li>)}</ul></>)}
            <p className="price big-price">{money(detail.price, detail.currency)} {detail.old_price && <span className="strike">{money(detail.old_price, detail.currency)}</span>}</p>
            <div className="row-gap detail-actions">
              <button className="btn black grow" onClick={() => { add(detail); setDetail(null); }}>Add to cart</button>
              <button className="btn grow" onClick={() => buyNow(detail)}>Buy on Selar</button>
            </div>
            <p className="hint center">Instant PDF delivery via Selar after payment.</p>
          </aside>
        </div>
      )}

      {reader && (
        <div className="overlay" onClick={() => setReader(null)}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>{reader.title}</h2><button className="icon-btn" aria-label="Close" onClick={() => setReader(null)}>{I.x}</button></div>
            <p className="reader-body">{reader.body}</p>
          </aside>
        </div>
      )}

      {notice && (
        <div className="overlay" onClick={() => setNotice('')}>
          <aside className="modal" onClick={e => e.stopPropagation()}>
            <div className="drawer-head"><h2>Almost ready</h2><button className="icon-btn" aria-label="Close" onClick={() => setNotice('')}>{I.x}</button></div>
            <p>{notice}</p>
            <button className="btn black wide checkout-btn" onClick={() => setNotice('')}>Got it</button>
          </aside>
        </div>
      )}
    </div>
  );
}
