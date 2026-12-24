'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, money, type Product, type Sale } from '@/lib/types';

type Conn = { configured: boolean; connected: boolean; productCount: number | null; error: string | null; env: { url: boolean; serverKey: boolean } } | null;
type Toast = { id: number; kind: 'ok' | 'err'; text: string };

const PASTELS = ['#ffd6e0', '#d9d4ff', '#ffe3a3', '#c8f2d4', '#c3d4ff', '#ffc7d9', '#f3e2ff', '#ffe0d1', '#d8f3dc'];
const emptyForm: any = {
  title: '', description: '', whats_inside: '', category: 'Beauty', custom_category: '',
  price: '', currency: 'USD', old_price: '', badge: '', rating: '', reviews: '',
  image_url: '', selar_url: '', visible: true, sort_order: 0, color: '#ffe3a3', cover: '#ffe3a3', book: '#171410', ink: '#ffffff', art: 'book',
};
const emptySale: any = { product_id: '', product_title: '', category: '', amount: '', currency: 'USD', sale_date: new Date().toISOString().slice(0, 10), buyer_email: '', notes: '' };

const I = {
  dash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  box: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>,
  cash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="2" y="6" width="20" height="12" rx="3" /><circle cx="12" cy="12" r="3" /></svg>,
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>,
  star: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" /></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></svg>,
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>,
};

export default function AdminPage() {
  const [state, setState] = useState<'loading' | 'setup' | 'login' | 'in'>('loading');
  const [conn, setConn] = useState<Conn>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [tab, setTab] = useState<'dashboard' | 'products' | 'sales'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [clicks, setClicks] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmBox, setConfirmBox] = useState<{ title: string; body: string; action: () => Promise<void> } | null>(null);
  const [busy, setBusy] = useState('');
  // products tab
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  // sales tab
  const [saleForm, setSaleForm] = useState<any>(emptySale);
  const [year, setYear] = useState(new Date().getFullYear());
  const csvRef = useRef<HTMLInputElement>(null);

  const toast = useCallback((kind: 'ok' | 'err', text: string) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, kind, text }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
  }, []);

  const load = useCallback(async () => {
    setLoadingData(true);
    try {
      const [pr, st] = await Promise.all([
        fetch('/api/admin/products').then(r => r.json()).catch(() => ({})),
        fetch('/api/admin/stats').then(r => r.json()).catch(() => ({})),
      ]);
      if (Array.isArray(pr.products)) setProducts(pr.products);
      if (pr.connection) setConn(pr.connection);
      if (Array.isArray(st.sales)) setSales(st.sales);
      if (Array.isArray(st.clicks)) setClicks(st.clicks);
      if (st.connection) setConn(st.connection);
    } finally { setLoadingData(false); }
  }, []);

  useEffect(() => {
    fetch('/api/admin/me').then(r => r.json()).then(async d => {
      if (d.connection) setConn(d.connection);
      if (!d.configured) setState('setup');
      else if (d.authed) { setState('in'); await load(); }
      else setState('login');
    }).catch(() => setState('login'));
  }, [load]);

  async function api(url: string, opts?: RequestInit) {
    const r = await fetch(url, opts);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
    return d;
  }

  async function login(e: any) {
    e.preventDefault(); setLoginError(''); setLoggingIn(true);
    try {
      await api('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      setPassword(''); setState('in'); await load();
      toast('ok', 'Welcome back! You are signed in.');
    } catch (err: any) { setLoginError(err.message); }
    finally { setLoggingIn(false); }
  }
  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setState('login'); setProducts([]); setSales([]); setClicks([]);
  }

  async function importStarter() {
    setBusy('import');
    try {
      const d = await api('/api/admin/products/import', { method: 'POST' });
      toast('ok', d.imported ? `Imported ${d.imported} starter products — they are now real products you can edit or delete.` : (d.message || 'Nothing to import.'));
      await load();
    } catch (err: any) { toast('err', err.message); }
    finally { setBusy(''); }
  }

  function openAdd() { setEditingId(null); setForm({ ...emptyForm, sort_order: products.length + 1 }); setEditorOpen(true); }
  function openEdit(p: Product) {
    setEditingId(p.id);
    setForm({
      ...p, whats_inside: (p.whats_inside || []).join('\n'),
      category: CATEGORIES.includes(p.category) ? p.category : '__custom',
      custom_category: CATEGORIES.includes(p.category) ? '' : p.category,
      old_price: p.old_price ?? '', rating: p.rating ?? '', reviews: p.reviews ?? '',
      badge: p.badge || '', image_url: p.image_url || '', selar_url: p.selar_url || '',
      color: p.color || '#ffe3a3',
    });
    setEditorOpen(true);
  }

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const d = await api('/api/admin/upload', { method: 'POST', body: fd });
      setForm((f: any) => ({ ...f, image_url: d.url }));
      toast('ok', 'Image uploaded.');
    } catch (err: any) { toast('err', err.message); }
    finally { setUploading(false); }
  }

  async function saveProduct(e: any) {
    e.preventDefault(); setSaving(true);
    const payload = {
      ...form,
      category: form.category === '__custom' ? (form.custom_category.trim() || 'eBooks') : form.category,
      whats_inside: String(form.whats_inside || '').split('\n').map(s => s.trim()).filter(Boolean),
      price: Number(form.price || 0),
    };
    delete payload.custom_category; delete payload.id;
    try {
      await api(editingId ? `/api/admin/products/${editingId}` : '/api/admin/products', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      toast('ok', editingId ? 'Product updated — the shopfront now shows your changes.' : 'Product added — it is live on the shopfront (if visible).');
      setEditorOpen(false); setEditingId(null); setForm(emptyForm);
      await load();
    } catch (err: any) { toast('err', err.message); }
    finally { setSaving(false); }
  }

  async function toggleVisible(p: Product) {
    setBusy('vis-' + p.id);
    try {
      await api(`/api/admin/products/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visible: !p.visible }) });
      setProducts(list => list.map(x => x.id === p.id ? { ...x, visible: !p.visible } : x));
      toast('ok', p.visible ? `"${p.title}" is now hidden from the shop.` : `"${p.title}" is now visible on the shop.`);
    } catch (err: any) { toast('err', err.message); }
    finally { setBusy(''); }
  }

  function askDeleteProduct(p: Product) {
    setConfirmBox({
      title: 'Delete this product?',
      body: `"${p.title}" will be removed from your database and the shopfront forever. This cannot be undone.`,
      action: async () => {
        await api(`/api/admin/products/${p.id}`, { method: 'DELETE' });
        setProducts(list => list.filter(x => x.id !== p.id));
        toast('ok', `"${p.title}" deleted.`);
        await load();
      },
    });
  }

  async function saveSale(e: any) {
    e.preventDefault(); setBusy('sale');
    const chosen = products.find(p => p.id === saleForm.product_id);
    const payload = {
      ...saleForm,
      product_title: saleForm.product_title || chosen?.title || '',
      category: saleForm.category || chosen?.category || '',
      amount: Number(saleForm.amount || chosen?.price || 0),
      currency: saleForm.currency || chosen?.currency || 'USD',
    };
    try {
      await api('/api/admin/sales', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      setSaleForm(emptySale);
      toast('ok', 'Sale recorded — dashboard updated.');
      await load();
    } catch (err: any) { toast('err', err.message); }
    finally { setBusy(''); }
  }

  function askDeleteSale(s: Sale) {
    setConfirmBox({
      title: 'Delete this sale record?',
      body: `${s.sale_date} · ${s.product_title} · ${money(Number(s.amount), s.currency)} will be removed from your analysis.`,
      action: async () => {
        await api(`/api/admin/sales/${s.id}`, { method: 'DELETE' });
        toast('ok', 'Sale record deleted.');
        await load();
      },
    });
  }

  async function importCsv(file: File) {
    setBusy('csv');
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) throw new Error('CSV looks empty — it needs a header row plus data rows.');
      const split = (line: string) => line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(c => c.trim().replace(/^"|"$/g, ''));
      const head = split(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, '_'));
      const rows = lines.slice(1).map(line => {
        const cells = split(line); const row: any = {};
        head.forEach((h, i) => { row[h] = cells[i] ?? ''; });
        return row;
      });
      const d = await api('/api/admin/sales/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows }) });
      toast('ok', `Imported ${d.imported} sales${d.skipped ? ` (${d.skipped} rows skipped)` : ''}.`);
      await load();
    } catch (err: any) { toast('err', err.message); }
    finally { setBusy(''); if (csvRef.current) csvRef.current.value = ''; }
  }

  const stats = useMemo(() => {
    const now = new Date();
    const sum = (list: Sale[], cur: string) => list.filter(s => s.currency === cur).reduce((a, s) => a + Number(s.amount || 0), 0);
    const inYear = sales.filter(s => new Date(s.sale_date).getFullYear() === year);
    const inMonth = sales.filter(s => { const d = new Date(s.sale_date); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); });
    const months = Array.from({ length: 12 }, (_, m) => {
      const list = inYear.filter(s => new Date(s.sale_date).getMonth() === m);
      return { m, USD: sum(list, 'USD'), NGN: sum(list, 'NGN') };
    });
    const byCat: Record<string, Record<string, number>> = {};
    for (const s of inYear) { const c = s.category || 'Other'; byCat[c] = byCat[c] || {}; byCat[c][s.currency] = (byCat[c][s.currency] || 0) + Number(s.amount || 0); }
    const byProduct: Record<string, { USD: number; NGN: number; count: number }> = {};
    for (const s of inYear) { byProduct[s.product_title] = byProduct[s.product_title] || { USD: 0, NGN: 0, count: 0 }; (byProduct[s.product_title] as any)[s.currency] += Number(s.amount || 0); byProduct[s.product_title].count++; }
    const clickCounts: Record<string, number> = {};
    for (const c of clicks) clickCounts[c.product_title] = (clickCounts[c.product_title] || 0) + 1;
    return {
      yearUSD: sum(inYear, 'USD'), yearNGN: sum(inYear, 'NGN'),
      monthUSD: sum(inMonth, 'USD'), monthNGN: sum(inMonth, 'NGN'),
      orders: inYear.length, months, byCat,
      top: Object.entries(byProduct).sort((a, b) => (b[1].USD + b[1].NGN) - (a[1].USD + a[1].NGN)).slice(0, 5),
      topClicks: Object.entries(clickCounts).sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [sales, clicks, year]);

  const visibleProducts = useMemo(() => products.filter(p =>
    (catFilter === 'All' || p.category === catFilter) &&
    (p.title + ' ' + p.category).toLowerCase().includes(query.toLowerCase())
  ), [products, query, catFilter]);
  const productCats = useMemo(() => ['All', ...Array.from(new Set(products.map(p => p.category)))], [products]);

  const toastsEl = (
    <div className="adm-toasts" aria-live="polite">
      {toasts.map(t => <div key={t.id} className={`adm-toast ${t.kind}`}>{t.kind === 'ok' ? '✓' : '⚠'} {t.text}</div>)}
    </div>
  );
  const confirmEl = confirmBox && (
    <div className="adm-overlay" role="dialog" aria-modal="true">
      <div className="adm-dialog">
        <h3>{confirmBox.title}</h3><p>{confirmBox.body}</p>
        <div className="adm-row">
          <button className="adm-btn ghost grow" onClick={() => setConfirmBox(null)}>Cancel</button>
          <button className="adm-btn danger grow" disabled={busy === 'confirm'} onClick={async () => {
            setBusy('confirm');
            try { await confirmBox.action(); setConfirmBox(null); }
            catch (err: any) { toast('err', err.message); }
            finally { setBusy(''); }
          }}>{busy === 'confirm' ? 'Deleting…' : 'Yes, delete'}</button>
        </div>
      </div>
    </div>
  );

  if (state === 'loading') return <main className="adm-shell"><div className="adm-login-card"><div className="adm-logo">V</div><p className="adm-muted">Loading your admin…</p></div>{toastsEl}</main>;
  if (state === 'setup') return (
    <main className="adm-shell"><div className="adm-login-card">
      <div className="adm-logo">V</div><h1>Votnet Shop Admin</h1>
      <p><strong>Setup needed:</strong> <code>ADMIN_PASSWORD</code> is not set in Vercel, so admin is locked.</p>
      <ol className="adm-steps">
        <li>Vercel project → Settings → Environment Variables</li>
        <li>Add <code>ADMIN_PASSWORD</code> (a strong password only you know)</li>
        <li>Add <code>ADMIN_SESSION_SECRET</code> (long random string)</li>
        <li>Redeploy, then sign in here</li>
      </ol>
      <p className="adm-muted">Never share your password or secret keys in chat.</p>
    </div>{toastsEl}</main>
  );
  if (state === 'login') return (
    <main className="adm-shell">
      <form className="adm-login-card" onSubmit={login}>
        <div className="adm-logo">V</div>
        <h1>Welcome back 👋</h1>
        <p className="adm-muted">Sign in to manage Votnet Shop — products, prices, Selar links and sales.</p>
        {loginError && <p className="adm-alert err">{loginError}</p>}
        <label className="adm-field">Admin password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoFocus required placeholder="Your admin password" />
        </label>
        <button className="adm-btn black wide big" type="submit" disabled={loggingIn}>{loggingIn ? 'Signing in…' : 'Sign in'}</button>
        <a className="adm-muted adm-center" href="/">← Back to shop</a>
      </form>{toastsEl}
    </main>
  );

  const maxMonth = Math.max(1, ...stats.months.map(m => Math.max(m.USD, m.NGN)));
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const connected = Boolean(conn?.connected);
  const previewPrice = Number(form.price || 0);

  return (
    <main className="adm-shell in">
      <aside className="adm-side">
        <div className="adm-brand"><span className="adm-logo small">V</span><div><strong>Votnet Shop</strong><span>Admin studio</span></div></div>
        <nav className="adm-nav">
          <button className={tab === 'products' ? 'on' : ''} onClick={() => setTab('products')}>{I.box} Products <em>{products.length}</em></button>
          <button className={tab === 'dashboard' ? 'on' : ''} onClick={() => setTab('dashboard')}>{I.dash} Analysis</button>
          <button className={tab === 'sales' ? 'on' : ''} onClick={() => setTab('sales')}>{I.cash} Sales <em>{sales.length}</em></button>
        </nav>
        <div className={`adm-conn ${connected ? 'ok' : 'bad'}`}>
          <span className="adm-dot" />
          <div>
            <strong>{connected ? 'Database connected' : 'Database not connected'}</strong>
            <span>{connected ? `${conn?.productCount ?? products.length} products in Supabase` : (conn?.error || 'Checking connection…')}</span>
          </div>
        </div>
        <div className="adm-side-foot">
          <a className="adm-btn ghost wide" href="/" target="_blank" rel="noreferrer">{I.eye} View shop</a>
          <button className="adm-btn ghost wide" onClick={logout}>{I.lock} Lock / Sign out</button>
        </div>
      </aside>

      <section className="adm-main">
        <header className="adm-top">
          <div>
            <h1>{tab === 'products' ? 'Your products' : tab === 'dashboard' ? 'Yearly analysis' : 'Sales'}</h1>
            <p className="adm-muted">{tab === 'products' ? 'Add, edit, hide or delete what shows on your shopfront.' : tab === 'dashboard' ? 'Revenue in USD and NGN, always shown separately.' : 'Record Selar sales here to keep your analysis true.'}</p>
          </div>
          {tab === 'products' && <button className="adm-btn yellow big" onClick={openAdd}>{I.plus} Add product</button>}
          {tab === 'dashboard' && (
            <select className="adm-year" aria-label="Year" value={year} onChange={e => setYear(Number(e.target.value))}>
              {[0, 1, 2, 3].map(i => { const y = new Date().getFullYear() - i; return <option key={y} value={y}>{y}</option>; })}
            </select>
          )}
        </header>

        <div className={`adm-conn mobile ${connected ? 'ok' : 'bad'}`}>
          <span className="adm-dot" />
          <div><strong>{connected ? 'Database connected' : 'Database not connected'}</strong>
          <span>{connected ? `${conn?.productCount ?? products.length} products in Supabase — changes go live instantly` : (conn?.error || 'Checking…')}</span></div>
        </div>
        {!connected && (
          <div className="adm-alert warn">
            <strong>⚠ Database not connected.</strong> {conn?.error || ''} The shopfront is showing starter products, and
            changes here cannot be saved until Supabase is connected in Vercel and the site redeploys.
            <button className="adm-btn small" onClick={load} disabled={loadingData}>{loadingData ? 'Checking…' : 'Re-check connection'}</button>
          </div>
        )}
        {connected && products.length === 0 && tab === 'products' && (
          <div className="adm-empty hero">
            <div className="adm-empty-icon">🛍️</div>
            <h2>Your database is connected — but empty</h2>
            <p>Import the 12 starter products as real products you can edit, hide and delete, or add your first product yourself.</p>
            <div className="adm-row center">
              <button className="adm-btn yellow big" onClick={importStarter} disabled={busy === 'import'}>{busy === 'import' ? 'Importing…' : 'Import starter products'}</button>
              <button className="adm-btn black big" onClick={openAdd}>{I.plus} Add product</button>
            </div>
          </div>
        )}

        {tab === 'products' && products.length > 0 && (
          <>
            <div className="adm-toolbar">
              <label className="adm-search">{I.search}<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products…" /></label>
              <div className="adm-pills">
                {productCats.map(c => <button key={c} className={catFilter === c ? 'on' : ''} onClick={() => setCatFilter(c)}>{c}</button>)}
              </div>
            </div>
            <p className="adm-muted">{visibleProducts.length} of {products.length} products · {products.filter(p => p.visible).length} visible on shop · {products.filter(p => p.selar_url).length} with Selar links</p>
            {visibleProducts.length === 0
              ? <div className="adm-empty"><h2>No products match</h2><p>Try another search or category.</p><button className="adm-btn black" onClick={() => { setQuery(''); setCatFilter('All'); }}>Clear filters</button></div>
              : <div className="adm-grid">
                  {visibleProducts.map(p => (
                    <article key={p.id} className={`adm-pcard ${p.visible ? '' : 'hidden-card'}`}>
                      <div className="adm-cover" style={{ background: p.color || '#ffe3a3' }}>
                        {p.image_url ? <img src={p.image_url} alt="" /> : <span className="adm-cover-title">{p.title}</span>}
                        {p.badge && <span className="adm-badge">{p.badge}</span>}
                        {!p.visible && <span className="adm-hidden-tag">Hidden</span>}
                      </div>
                      <div className="adm-pbody">
                        <div className="adm-row between"><span className="adm-cat">{p.category}</span><strong className="adm-price">{money(p.price, p.currency)}{p.old_price ? <s>{money(p.old_price, p.currency)}</s> : null}</strong></div>
                        <h3>{p.title}</h3>
                        <div className="adm-row">
                          <span className={`adm-pill ${p.selar_url ? 'ok' : 'missing'}`}>{p.selar_url ? '✓ Selar connected' : 'Selar link missing'}</span>
                          {p.rating ? <span className="adm-rating">{I.star} {p.rating} ({p.reviews || 0})</span> : null}
                        </div>
                        <div className="adm-actions">
                          <button className="adm-btn black grow" onClick={() => openEdit(p)}>Edit</button>
                          <button className="adm-btn ghost grow" disabled={busy === 'vis-' + p.id} onClick={() => toggleVisible(p)}>{p.visible ? 'Hide' : 'Show'}</button>
                          <button className="adm-btn danger-ghost" aria-label={`Delete ${p.title}`} onClick={() => askDeleteProduct(p)}>Delete</button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>}
          </>
        )}
        {tab === 'products' && products.length === 0 && connected && (
          <p className="adm-muted adm-center">Tip: after importing, every product here is a real database row — Edit, Hide and Delete change your live shopfront instantly.</p>
        )}

        {tab === 'dashboard' && (
          <>
            <div className="adm-stats">
              <div className="adm-stat yellow"><span>Revenue {year} · USD</span><strong>{money(stats.yearUSD, 'USD')}</strong></div>
              <div className="adm-stat green"><span>Revenue {year} · NGN</span><strong>{money(stats.yearNGN, 'NGN')}</strong></div>
              <div className="adm-stat"><span>This month · USD</span><strong>{money(stats.monthUSD, 'USD')}</strong></div>
              <div className="adm-stat"><span>This month · NGN</span><strong>{money(stats.monthNGN, 'NGN')}</strong></div>
              <div className="adm-stat"><span>Orders recorded ({year})</span><strong>{stats.orders}</strong></div>
              <div className="adm-stat"><span>Checkout clicks</span><strong>{clicks.length}</strong></div>
            </div>
            {sales.length === 0
              ? <div className="adm-empty"><div className="adm-empty-icon">📈</div><h2>No sales recorded yet</h2><p>Record your first Selar sale and your yearly analysis appears here. No fake numbers, ever.</p><button className="adm-btn yellow big" onClick={() => setTab('sales')}>Record a sale</button></div>
              : <>
                  <div className="adm-panel">
                    <h2>Monthly revenue {year}</h2>
                    <div className="adm-chart">
                      {stats.months.map(m => (
                        <div className="adm-chart-col" key={m.m} title={`${monthNames[m.m]}: ${money(m.USD, 'USD')} / ${money(m.NGN, 'NGN')}`}>
                          <div className="adm-bars">
                            <div className="adm-bar usd" style={{ height: `${Math.max(2, (m.USD / maxMonth) * 100)}%` }} />
                            <div className="adm-bar ngn" style={{ height: `${Math.max(2, (m.NGN / maxMonth) * 100)}%` }} />
                          </div><span>{monthNames[m.m]}</span>
                        </div>
                      ))}
                    </div>
                    <p className="adm-muted">Yellow = USD · Green = NGN — shown separately, never mixed.</p>
                  </div>
                  <div className="adm-two">
                    <div className="adm-panel"><h2>Revenue by category</h2>
                      {Object.entries(stats.byCat).map(([c, v]) => <p key={c} className="adm-list-row"><span>{c}</span><strong>{v.USD ? money(v.USD, 'USD') + ' ' : ''}{v.NGN ? money(v.NGN, 'NGN') : ''}</strong></p>)}
                      <h2>Most checkout clicks</h2>
                      {stats.topClicks.length === 0 ? <p className="adm-muted">No checkout clicks yet.</p> : stats.topClicks.map(([t, n]) => <p key={t} className="adm-list-row"><span>{t}</span><strong>{n}</strong></p>)}
                    </div>
                    <div className="adm-panel"><h2>Top products</h2>
                      {stats.top.map(([t, v]) => <p key={t} className="adm-list-row"><span>{t} ({v.count})</span><strong>{v.USD ? money(v.USD, 'USD') + ' ' : ''}{v.NGN ? money(v.NGN, 'NGN') : ''}</strong></p>)}
                      <h2>Recent sales</h2>
                      {sales.slice(0, 8).map(s => <p key={s.id} className="adm-list-row"><span>{s.sale_date} · {s.product_title}</span><strong>{money(Number(s.amount), s.currency)}</strong></p>)}
                    </div>
                  </div>
                </>}
          </>
        )}

        {tab === 'sales' && (
          <>
            <form className="adm-panel adm-form" onSubmit={saveSale}>
              <h2>Record a sale</h2>
              <label className="adm-field">Product
                <select value={saleForm.product_id} onChange={e => {
                  const p = products.find(x => x.id === e.target.value);
                  setSaleForm({ ...saleForm, product_id: e.target.value, product_title: p?.title || '', category: p?.category || '', amount: p?.price ?? '', currency: p?.currency || 'USD' });
                }}>
                  <option value="">— Choose a product or type below —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.title} · {money(p.price, p.currency)}</option>)}
                </select>
              </label>
              <label className="adm-field">Product title<input value={saleForm.product_title} onChange={e => setSaleForm({ ...saleForm, product_title: e.target.value })} placeholder="e.g. WhatsApp Sales Pack" /></label>
              <div className="adm-form-row">
                <label className="adm-field">Amount *<input required type="number" min="0" step="any" value={saleForm.amount} onChange={e => setSaleForm({ ...saleForm, amount: e.target.value })} /></label>
                <label className="adm-field">Currency<select value={saleForm.currency} onChange={e => setSaleForm({ ...saleForm, currency: e.target.value })}><option value="USD">USD ($)</option><option value="NGN">NGN (₦)</option></select></label>
                <label className="adm-field">Date<input type="date" value={saleForm.sale_date} onChange={e => setSaleForm({ ...saleForm, sale_date: e.target.value })} /></label>
              </div>
              <div className="adm-form-row">
                <label className="adm-field">Buyer email (optional)<input type="email" value={saleForm.buyer_email} onChange={e => setSaleForm({ ...saleForm, buyer_email: e.target.value })} /></label>
                <label className="adm-field">Notes (optional)<input value={saleForm.notes} onChange={e => setSaleForm({ ...saleForm, notes: e.target.value })} /></label>
              </div>
              <div className="adm-row">
                <button className="adm-btn yellow big" type="submit" disabled={busy === 'sale'}>{busy === 'sale' ? 'Recording…' : 'Record sale'}</button>
                <button className="adm-btn ghost" type="button" disabled={busy === 'csv'} onClick={() => csvRef.current?.click()}>{busy === 'csv' ? 'Importing…' : 'Import CSV'}</button>
                <input ref={csvRef} type="file" accept=".csv,text/csv" hidden onChange={e => e.target.files?.[0] && importCsv(e.target.files[0])} />
              </div>
              <p className="adm-muted">CSV columns: product_title, amount, currency, sale_date, buyer_email. Selar auto-sync via Zapier webhook is Phase 2.</p>
            </form>
            <div className="adm-panel">
              <h2>Sales ({sales.length})</h2>
              {sales.length === 0
                ? <p className="adm-muted">No sales recorded yet — your first one will appear here.</p>
                : sales.map(s => (
                    <div key={s.id} className="adm-list-row">
                      <span><strong>{s.product_title}</strong><br /><small className="adm-muted">{s.sale_date}{s.buyer_email ? ` · ${s.buyer_email}` : ''}</small></span>
                      <span className="adm-row"><strong>{money(Number(s.amount), s.currency)}</strong>
                      <button className="adm-btn danger-ghost small" onClick={() => askDeleteSale(s)}>Delete</button></span>
                    </div>
                  ))}
            </div>
          </>
        )}
      </section>

      <nav className="adm-bottomnav">
        <button className={tab === 'products' ? 'on' : ''} onClick={() => setTab('products')}>{I.box}<span>Products</span></button>
        <button className={tab === 'dashboard' ? 'on' : ''} onClick={() => setTab('dashboard')}>{I.dash}<span>Analysis</span></button>
        <button className={tab === 'sales' ? 'on' : ''} onClick={() => setTab('sales')}>{I.cash}<span>Sales</span></button>
        <button onClick={logout}>{I.lock}<span>Lock</span></button>
      </nav>

      {editorOpen && (
        <div className="adm-overlay sheet" role="dialog" aria-modal="true">
          <form className="adm-sheet" onSubmit={saveProduct}>
            <div className="adm-sheet-head">
              <div><h2>{editingId ? 'Edit product' : 'Add a new product'}</h2><p className="adm-muted">This is exactly how it will look on your shopfront.</p></div>
              <button type="button" className="adm-icon-btn" aria-label="Close" onClick={() => setEditorOpen(false)}>✕</button>
            </div>
            <div className="adm-editor">
              <div className="adm-editor-form">
                <label className="adm-field">Title *<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. 30-Day Glow Routine Planner" /></label>
                <div className="adm-form-row">
                  <label className="adm-field">Category
                    <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      <option value="__custom">＋ Custom category…</option>
                    </select>
                  </label>
                  {form.category === '__custom' && <label className="adm-field">Custom category<input value={form.custom_category} onChange={e => setForm({ ...form, custom_category: e.target.value })} placeholder="e.g. Fitness" /></label>}
                </div>
                <div className="adm-form-row">
                  <label className="adm-field">Price *<input required type="number" min="0" step="any" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="12" /></label>
                  <label className="adm-field">Currency<select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}><option value="USD">USD ($)</option><option value="NGN">NGN (₦)</option></select></label>
                  <label className="adm-field">Old price<input type="number" min="0" step="any" value={form.old_price} onChange={e => setForm({ ...form, old_price: e.target.value })} placeholder="Optional" /></label>
                </div>
                <label className="adm-field">Selar product link
                  <input value={form.selar_url} onChange={e => setForm({ ...form, selar_url: e.target.value })} placeholder="https://selar.co/… (paste after listing on Selar)" />
                  <small className="adm-muted">{form.selar_url ? '✓ Checkout will send buyers to this Selar page.' : 'Without this, checkout shows “being connected” for this product.'}</small>
                </label>
                <label className="adm-field">Description<textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What is it? Who is it for?" /></label>
                <label className="adm-field">What&apos;s inside (one per line)<textarea rows={4} value={form.whats_inside} onChange={e => setForm({ ...form, whats_inside: e.target.value })} placeholder={'30 daily pages\nHabit tracker\nWeekly check-ins'} /></label>
                <div className="adm-form-row">
                  <label className="adm-field">Badge<input value={form.badge} onChange={e => setForm({ ...form, badge: e.target.value })} placeholder="NEW / BESTSELLER" /></label>
                  <label className="adm-field">Rating<input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })} placeholder="4.8" /></label>
                  <label className="adm-field">Reviews<input type="number" min="0" value={form.reviews} onChange={e => setForm({ ...form, reviews: e.target.value })} placeholder="120" /></label>
                </div>
                <fieldset className="adm-fieldset">
                  <legend>Cover design</legend>
                  <div className="adm-form-row">
                    <label className="adm-field">Art style
                      <select value={form.art || 'book'} onChange={e => setForm({ ...form, art: e.target.value })}>
                        <option value="book">📕 Tilted book</option>
                        <option value="phone">📱 Phone + swatches</option>
                        <option value="stack">📚 Book stack (bundle)</option>
                        <option value="checklist">✅ Checklist book</option>
                      </select>
                    </label>
                    <label className="adm-field">Cover background
                      <span className="adm-swatches">{PASTELS.map(c => <button type="button" key={c} aria-label={c} className={(form.cover || form.color) === c ? 'on' : ''} style={{ background: c }} onClick={() => setForm({ ...form, cover: c, color: c })} />)}</span>
                    </label>
                  </div>
                  <div className="adm-form-row">
                    <label className="adm-field">Book colour<input type="color" value={form.book || '#171410'} onChange={e => setForm({ ...form, book: e.target.value })} /></label>
                    <label className="adm-field">Text colour<input type="color" value={form.ink || '#ffffff'} onChange={e => setForm({ ...form, ink: e.target.value })} /></label>
                  </div>
                  <label className="adm-field">…or upload a cover image<input type="file" accept="image/*" onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0])} />{uploading && <small className="adm-muted">Uploading…</small>}</label>
                  <label className="adm-field">…or image URL<input value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://… (overrides the art above)" /></label>
                </fieldset>
                <label className="adm-switch-row">
                  <span><strong>Visible on shopfront</strong><small className="adm-muted">Hidden products stay saved but customers can't see them.</small></span>
                  <button type="button" role="switch" aria-checked={form.visible} className={`adm-switch ${form.visible ? 'on' : ''}`} onClick={() => setForm({ ...form, visible: !form.visible })}><span /></button>
                </label>
              </div>
              <div className="adm-preview">
                <p className="adm-muted adm-center">Live preview</p>
                <article className="adm-pcard preview-card">
                  <div className="adm-cover" style={{ background: form.cover || form.color || '#ffe3a3' }}>
                    {form.image_url ? <img src={form.image_url} alt="" /> : <span className="adm-cover-title" style={{ background: form.book || '#171410', color: form.ink || '#fff' }}>{form.title || 'Your product title'}</span>}
                    {form.badge && <span className="adm-badge">{form.badge}</span>}
                  </div>
                  <div className="adm-pbody">
                    <div className="adm-row between"><span className="adm-cat">{form.category === '__custom' ? (form.custom_category || 'Custom') : form.category}</span><strong className="adm-price">{money(previewPrice, form.currency)}{form.old_price ? <s>{money(Number(form.old_price), form.currency)}</s> : null}</strong></div>
                    <h3>{form.title || 'Your product title'}</h3>
                    <span className={`adm-pill ${form.selar_url ? 'ok' : 'missing'}`}>{form.selar_url ? '✓ Selar connected' : 'Selar link missing'}</span>
                  </div>
                </article>
              </div>
            </div>
            <div className="adm-sheet-foot">
              <button type="button" className="adm-btn ghost grow" onClick={() => setEditorOpen(false)}>Cancel</button>
              <button type="submit" className="adm-btn yellow grow big" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add product to shop'}</button>
            </div>
          </form>
        </div>
      )}
      {confirmEl}
      {toastsEl}
    </main>
  );
}
