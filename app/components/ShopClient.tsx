'use client';
import { useMemo, useState } from 'react';
import type { Product } from '@/lib/types';
import { money } from '@/lib/types';

const TUTORIALS = [
  { title: 'Use your planner on your phone', mins: '2 min', body: 'Your PDF works beautifully on your phone — no printing needed.', steps: ['Download the PDF from Selar after payment.', 'Open it in your phone PDF app (Files, Drive or Adobe Acrobat).', 'Add it to favourites or your home screen for one-tap access.', 'Use the app\'s pen/highlight tools to tick off pages digitally.'] },
  { title: 'Print your planner at home', mins: '3 min', body: 'Prefer paper? Print only the pages you will write on.', steps: ['Open the PDF and choose Actual size (100%).', 'Print single-sided for writing space — A4 and US Letter both work.', 'Use slightly thicker paper (90–100gsm) so pens do not bleed through.', 'Hole-punch and file in a binder, or clip the week to your fridge.'] },
  { title: 'Start a 30-day glow routine', mins: '4 min', body: 'Consistency beats intensity — build the habit first.', steps: ['Week 1: pick one morning step and one night step only.', 'Tick them off daily in your planner, even imperfect days.', 'Add one new step each week instead of changing everything at once.', 'Compare your week-one and week-four check-in notes and photos.'] },
  { title: 'Build your first capsule wardrobe', mins: '5 min', body: 'Fewer pieces, more outfits, zero morning stress.', steps: ['Start with colours you already wear most.', 'Choose 10 core pieces that all mix together.', 'Add 3 statement pieces for personality.', 'Photograph outfits that work and save them as your formula bank.'] },
  { title: 'Plan a week of meals in 15 minutes', mins: '3 min', body: 'One calm page beats seven daily decisions.', steps: ['Check what is already in your fridge and cupboards.', 'Pick 3 dinners you can cook on repeat this week.', 'Write the grocery list straight from those meals.', 'Leave one flex night for leftovers or eating out.'] },
  { title: 'Sell with WhatsApp without spamming', mins: '4 min', body: 'For business owners using the WhatsApp Sales Pack.', steps: ['Post one Status from the 30-day calendar every morning.', 'Reply to every Status viewer with the matching copy-paste message.', 'Follow up once after 24 hours — then let it rest.', 'Track replies weekly and repeat what gets answers.'] },
];
const POSTS = [
  { title: 'A calmer week starts with one page', mins: '3 min read', body: 'You do not need a perfect system. Plan meals, mornings and your top three priorities on one page, then let the rest of the week follow that page. When everything lives in one place, your brain stops rehearsing it at 2am. Start tonight: write tomorrow\'s top three, one meal you will cook, and one small thing just for you. That single page is the whole system — repeat it weekly and watch the calm compound.' },
  { title: 'Why bundles save you money and time', mins: '2 min read', body: 'A bundle puts matching planners together at one price, one checkout and one download — no hunting through separate files or paying full price five times. The Fresh Start Lifestyle Bundle pairs glow, meals, goals, mornings and style so each planner reinforces the others: your morning journal sets the day your meal plan feeds and your goals page steers. One decision, a whole system.' },
  { title: 'Small routines, visible glow', mins: '4 min read', body: 'Skin, sleep, water and movement compound quietly. Track just those four for 30 days — a tick per day, nothing fancy — and compare your week-one and week-four notes. Most people are shocked less by the mirror than by the energy: fewer afternoon crashes, calmer skin, better sleep. The secret was never a miracle product; it was seeing the pattern and keeping the streak kind, not perfect.' },
  { title: 'Your wardrobe already has 30 outfits', mins: '3 min read', body: 'Most closets hide outfits their owners have never worn. Pick five bottoms and six tops that share a colour story and you already own thirty combinations — before accessories. Photograph each pairing once, save the winners, and getting dressed becomes choosing from a menu instead of solving a puzzle. A capsule guide simply makes that menu on purpose.' },
];

/* Storefront pills, matching the app design. Any extra category an admin
   adds products under is appended so those products stay reachable. */
const SHOP_CATEGORIES = ['Beauty', 'Style', 'Wellness', 'Business', 'AI Tools'];

const ART_FALLBACK: Record<string, { art: string; book: string; ink: string; cover: string }> = {
  '30-Day Glow Routine Planner': { art: 'book', book: '#e75480', ink: '#ffffff', cover: '#ffd6e0' },
  'The Capsule Wardrobe Starter Guide': { art: 'book', book: '#5b4bc4', ink: '#ffffff', cover: '#d9d4ff' },
  'The Fresh Start Lifestyle Bundle': { art: 'stack', book: '#ff8a00', ink: '#171410', cover: '#ffe3a3' },
  'Weekly Meal and Self-Care Planner': { art: 'book', book: '#2f9e5f', ink: '#ffffff', cover: '#c8f2d4' },
  'Year of Goals Life Planner': { art: 'book', book: '#171410', ink: '#ffd84d', cover: '#ffe9a8' },
  'Outfit Formulas Handbook': { art: 'phone', book: '#3b6fd4', ink: '#ffffff', cover: '#c3d4ff' },
  'Hair Care by Hair Type': { art: 'book', book: '#c2185b', ink: '#ffffff', cover: '#ffc7d9' },
  'Personal Color and Style Guide': { art: 'phone', book: '#7b1fa2', ink: '#ffffff', cover: '#f3e2ff' },
  'Skincare Routine Builder': { art: 'book', book: '#ef6c00', ink: '#ffffff', cover: '#ffe0d1' },
  'Morning Reset Journal': { art: 'book', book: '#1b7a43', ink: '#ffffff', cover: '#d8f3dc' },
  'WhatsApp Sales Pack for Nigerian Businesses': { art: 'checklist', book: '#128c4a', ink: '#ffffff', cover: '#c8f2d4' },
  'Content Calendar for Small Businesses': { art: 'checklist', book: '#171410', ink: '#ffd84d', cover: '#ffe3a3' },
};
const CAT_ART: Record<string, { art: string; book: string; ink: string }> = {
  Beauty: { art: 'book', book: '#e75480', ink: '#ffffff' },
  Style: { art: 'phone', book: '#5b4bc4', ink: '#ffffff' },
  Wellness: { art: 'book', book: '#1b7a43', ink: '#ffffff' },
  Business: { art: 'checklist', book: '#128c4a', ink: '#ffffff' },
  'AI Tools': { art: 'phone', book: '#171410', ink: '#ffd84d' },
};
export function resolveArt(p: Product) {
  const fb = ART_FALLBACK[p.title];
  const cat = CAT_ART[p.category] || { art: 'book', book: '#171410', ink: '#ffffff' };
  return {
    art: p.art || fb?.art || cat.art,
    book: p.book || fb?.book || cat.book,
    ink: p.ink || fb?.ink || cat.ink,
    cover: p.cover || p.color || fb?.cover || coverColor(p),
  };
}

/** Crafted CSS product mockup: tilted book / phone+swatches / stack / checklist. */
function CoverArt({ p, big }: { p: Product; big?: boolean }) {
  const a = resolveArt(p);
  if (p.image_url) return <img src={p.image_url} alt={p.title} />;
  const short = p.title.replace(/^The /, '');
  if (a.art === 'phone') return (
    <span className={`mock mock-phone ${big ? 'big' : ''}`} aria-hidden="true">
      <span className="phone" style={{ background: a.book, color: a.ink }}>
        <span className="phone-notch" /><small>{p.category.toUpperCase()}</small><strong>{short}</strong>
        <span className="swatches"><i style={{ background: '#ffd6e0' }} /><i style={{ background: '#ffe3a3' }} /><i style={{ background: '#c8f2d4' }} /><i style={{ background: '#c3d4ff' }} /></span>
      </span>
    </span>
  );
  if (a.art === 'stack') return (
    <span className={`mock mock-stack ${big ? 'big' : ''}`} aria-hidden="true">
      <span className="stack-book b3" style={{ background: '#5b4bc4' }} />
      <span className="stack-book b2" style={{ background: '#e75480' }} />
      <span className="stack-book b1" style={{ background: a.book, color: a.ink }}><small>{p.category.toUpperCase()}</small><strong>{short}</strong><em>5 planners · PDF</em></span>
    </span>
  );
  if (a.art === 'checklist') return (
    <span className={`mock mock-check ${big ? 'big' : ''}`} aria-hidden="true">
      <span className="book" style={{ background: a.book, color: a.ink }}>
        <small>{p.category.toUpperCase()}</small><strong>{short}</strong>
        <span className="checks"><i>✓</i><i>✓</i><i>✓</i></span>
      </span>
    </span>
  );
  return (
    <span className={`mock mock-book ${big ? 'big' : ''}`} aria-hidden="true">
      <span className="book" style={{ background: a.book, color: a.ink }}>
        <small>{p.category.toUpperCase()}</small><strong>{short}</strong><em>PDF · Instant download</em>
      </span>
    </span>
  );
}

const CAT_DOTS: Record<string, string> = { All: '#171410', Beauty: '#e75480', Style: '#5b4bc4', Wellness: '#2fbf71', Business: '#128c4a', 'AI Tools': '#ff8a00', eBooks: '#3b6fd4', Templates: '#ef6c00', Services: '#c2185b' };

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
  const [reader, setReader] = useState<{ title: string; body: string; steps?: string[] } | null>(null);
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
          <nav className="topnav" aria-label="Main">
            <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>Shop</button>
            <button className={tab === 'tutorials' ? 'on' : ''} onClick={() => setTab('tutorials')}>Tutorials</button>
            <button className={tab === 'blog' ? 'on' : ''} onClick={() => setTab('blog')}>Blog</button>
          </nav>
          <div className="top-actions">
            <button aria-label="Toggle dark mode" className="icon-btn" onClick={() => setDark(d => !d)}>{dark ? I.sun : I.moon}</button>
            <button aria-label="Open cart" className="icon-btn" onClick={() => setCartOpen(true)}>{I.cart}{cart.length > 0 && <span className="cart-count">{cart.length}</span>}</button>
          </div>
        </header>

        <main className="wrap">
          {tab === 'shop' && (<>
            <section className="hero">
              <div className="hero-copy">
                <h1>Planners and guides for a <mark>glowing, organized</mark> life.</h1>
                <p>Beauty routines, style guides and lifestyle planners. Pick one, pay, and start using it on your phone today.</p>
                <div className="chips">
                  <span>{I.bolt} Instant download</span>
                  <span>{I.check} One-time price</span>
                  <span>{I.doc} Print or read on a phone</span>
                </div>
              </div>
              {bundle && (
                <button className="hero-visual" style={{ background: resolveArt(bundle).cover }} onClick={() => setDetail(bundle)} aria-label={bundle.title}>
                  <CoverArt p={bundle} big />
                  <span className="hero-visual-tag">{bundle.title} · {money(bundle.price, bundle.currency)}</span>
                </button>
              )}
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
              {cats.map(c => <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'pill on' : 'pill'} onClick={() => setCat(c)}><i className="cat-dot" style={{ background: CAT_DOTS[c] || '#ffb703' }} />{c}</button>)}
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
                    <button className="cover" style={{ background: resolveArt(p).cover }} onClick={() => setDetail(p)} aria-label={p.title}>
                      <CoverArt p={p} />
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
                  <span className="list-tile" style={{ background: ['#ffd6e0', '#d9d4ff', '#c8f2d4', '#ffe3a3', '#c3d4ff', '#ffc7d9'][i % 6] }}>{I.play}</span>
                  <div className="list-copy"><h3>{t.title}</h3><p>{t.body}</p><small className="list-meta">{(t as any).mins}</small></div>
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
                  <div className="list-copy"><h3>{t.title}</h3><p>{t.body}</p><small className="list-meta">{(t as any).mins}</small></div>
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
                  <span className="cart-thumb" style={{ background: resolveArt(p).cover }}>{p.image_url ? <img src={p.image_url} alt="" /> : <strong>{p.title.slice(0, 1)}</strong>}</span>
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
                <span className="cart-thumb" style={{ background: resolveArt(p).cover }}>{p.image_url ? <img src={p.image_url} alt="" /> : <strong>{p.title.slice(0, 1)}</strong>}</span>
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
            <div className="cover big" style={{ background: resolveArt(detail).cover }}>
              <CoverArt p={detail} big />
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
            <p className="reader-body">{reader.body}</p>{reader.steps && <ol className="reader-steps">{reader.steps.map((st, i) => <li key={i}><span>{i + 1}</span>{st}</li>)}</ol>}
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
