'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CATEGORIES, money, type Product, type Sale } from '@/lib/types';

const emptyForm: any = {
  title: '', description: '', whats_inside: '', category: 'Beauty', custom_category: '',
  price: '', currency: 'USD', old_price: '', badge: '', rating: '', reviews: '',
  image_url: '', selar_url: '', visible: true, sort_order: 0,
};

export default function AdminPage() {
  const [state, setState] = useState<'loading' | 'setup' | 'login' | 'in'>('loading');
  const [supabaseOk, setSupabaseOk] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<'dashboard' | 'products' | 'sales'>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [clicks, setClicks] = useState<any[]>([]);
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [saleForm, setSaleForm] = useState<any>({ product_id: '', product_title: '', category: '', amount: '', currency: 'USD', sale_date: new Date().toISOString().slice(0, 10), buyer_email: '', notes: '' });
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const [pr, st] = await Promise.all([
      fetch('/api/admin/products').then(r => r.json()).catch(() => ({})),
      fetch('/api/admin/stats').then(r => r.json()).catch(() => ({})),
    ]);
    if (pr.products) setProducts(pr.products);
    if (typeof pr.configured === 'boolean') setSupabaseOk(pr.configured);
    if (st.sales) setSales(st.sales);
    if (st.clicks) setClicks(st.clicks);
  }, []);

  useEffect(() => {
    fetch('/api/admin/me').then(r => r.json()).then(async d => {
      setSupabaseOk(Boolean(d.supabase));
      if (!d.configured) setState('setup');
      else if (d.authed) { setState('in'); await load(); }
      else setState('login');
    }).catch(() => setState('login'));
  }, [load]);

  async function login(e: any) {
    e.preventDefault(); setError('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Login failed.'); return; }
    setPassword(''); setState('in'); await load();
  }
  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setState('login');
  }

  async function uploadImage(file: File) {
    setUploading(true); setError('');
    const fd = new FormData(); fd.append('file', file);
    const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const d = await r.json().catch(() => ({}));
    setUploading(false);
    if (!r.ok) { setError(d.error || 'Upload failed.'); return; }
    setForm((f: any) => ({ ...f, image_url: d.url }));
    setNotice('Image uploaded.');
  }

  async function saveProduct(e: any) {
    e.preventDefault(); setError(''); setNotice('');
    const payload = {
      ...form,
      category: form.category === '__custom' ? (form.custom_category || 'eBooks') : form.category,
      whats_inside: String(form.whats_inside || '').split('\n').map(s => s.trim()).filter(Boolean),
      price: Number(form.price || 0),
    };
    delete payload.custom_category;
    const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
    const r = await fetch(url, { method: editingId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Could not save product.'); return; }
    setForm(emptyForm); setEditingId(null); setNotice('Product saved. It now shows on the shopfront (if visible).');
    await load();
  }

  function editProduct(p: Product) {
    setEditingId(p.id);
    setForm({ ...p, whats_inside: (p.whats_inside || []).join('\n'), custom_category: '', old_price: p.old_price ?? '', rating: p.rating ?? '', reviews: p.reviews ?? '', badge: p.badge || '', image_url: p.image_url || '', selar_url: p.selar_url || '' });
    setTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function toggleVisible(p: Product) {
    const r = await fetch(`/api/admin/products/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visible: !p.visible }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Could not update.'); return; }
    await load();
  }
  async function deleteProduct(p: Product) {
    if (!confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    const r = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Could not delete.'); return; }
    await load();
  }

  async function saveSale(e: any) {
    e.preventDefault(); setError(''); setNotice('');
    const chosen = products.find(p => p.id === saleForm.product_id);
    const payload = {
      ...saleForm,
      product_title: saleForm.product_title || chosen?.title || '',
      category: saleForm.category || chosen?.category || '',
      amount: Number(saleForm.amount || chosen?.price || 0),
      currency: saleForm.currency || chosen?.currency || 'USD',
    };
    const r = await fetch('/api/admin/sales', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Could not record sale.'); return; }
    setSaleForm({ product_id: '', product_title: '', category: '', amount: '', currency: 'USD', sale_date: new Date().toISOString().slice(0, 10), buyer_email: '', notes: '' });
    setNotice('Sale recorded. Dashboard updated.');
    await load();
  }
  async function deleteSale(s: Sale) {
    if (!confirm('Delete this sale record?')) return;
    const r = await fetch(`/api/admin/sales/${s.id}`, { method: 'DELETE' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'Could not delete.'); return; }
    await load();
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

  if (state === 'loading') return <main className="admin-wrap"><p>Loading admin…</p></main>;
  if (state === 'setup') return (
    <main className="admin-wrap"><div className="admin-card">
      <h1>Votnet Shop Admin</h1>
      <p><strong>Setup needed:</strong> the <code>ADMIN_PASSWORD</code> environment variable is not set, so admin access is locked.</p>
      <ol>
        <li>Open your project in Vercel → Settings → Environment Variables.</li>
        <li>Add <code>ADMIN_PASSWORD</code> with a strong password only you know.</li>
        <li>Add <code>ADMIN_SESSION_SECRET</code> with a long random string.</li>
        <li>Redeploy, then come back to <code>/admin</code> and sign in.</li>
      </ol>
      <p className="hint">Never share your password or secret keys in chat.</p>
    </div></main>
  );
  if (state === 'login') return (
    <main className="admin-wrap"><form className="admin-card" onSubmit={login}>
      <h1>Votnet Shop Admin</h1>
      <p>Enter your admin password to continue.</p>
      {error && <p className="error">{error}</p>}
      <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoFocus required /></label>
      <button className="btn black wide" type="submit">Sign in</button>
      <p className="hint"><a href="/">← Back to shop</a></p>
    </form></main>
  );

  const maxMonth = Math.max(1, ...stats.months.map(m => Math.max(m.USD, m.NGN)));
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <main className="admin-wrap wide-admin">
      <header className="admin-head">
        <h1><span className="logo-mark">V</span> Votnet Shop Admin</h1>
        <div className="row-gap"><a className="btn" href="/">View shop</a><button className="btn" onClick={logout}>Lock / Sign out</button></div>
      </header>
      {!supabaseOk && <p className="warn">Supabase is not connected yet — you are seeing the starter catalog, and saving products/sales is disabled until you add the Supabase keys in Vercel and redeploy (see README). Nothing you enter here will be saved yet.</p>}
      {error && <p className="error">{error}</p>}
      {notice && <p className="success">{notice}</p>}
      <nav className="admin-tabs">
        {(['dashboard', 'products', 'sales'] as const).map(t => <button key={t} className={tab === t ? 'pill on' : 'pill'} onClick={() => setTab(t)}>{t === 'dashboard' ? 'Analysis' : t === 'products' ? 'Products' : 'Sales'}</button>)}
      </nav>

      {tab === 'dashboard' && (
        <section>
          <div className="row-between"><h2>Yearly analysis</h2>
            <select aria-label="Year" value={year} onChange={e => setYear(Number(e.target.value))}>
              {[0, 1, 2, 3].map(i => { const y = new Date().getFullYear() - i; return <option key={y} value={y}>{y}</option>; })}
            </select>
          </div>
          <div className="stat-grid">
            <div className="stat"><span>Revenue {year} (USD)</span><strong>{money(stats.yearUSD, 'USD')}</strong></div>
            <div className="stat"><span>Revenue {year} (NGN)</span><strong>{money(stats.yearNGN, 'NGN')}</strong></div>
            <div className="stat"><span>This month (USD)</span><strong>{money(stats.monthUSD, 'USD')}</strong></div>
            <div className="stat"><span>This month (NGN)</span><strong>{money(stats.monthNGN, 'NGN')}</strong></div>
            <div className="stat"><span>Orders recorded ({year})</span><strong>{stats.orders}</strong></div>
            <div className="stat"><span>Checkout clicks</span><strong>{clicks.length}</strong></div>
          </div>
          {sales.length === 0
            ? <p className="empty">No sales recorded yet. Record your first sale in the Sales tab and your yearly analysis will appear here. (Selar auto-sync via Zapier webhook is Phase 2.)</p>
            : (<>
              <h3>Monthly revenue {year}</h3>
              <div className="chart">
                {stats.months.map(m => (
                  <div className="chart-col" key={m.m} title={`${monthNames[m.m]}: ${money(m.USD, 'USD')} / ${money(m.NGN, 'NGN')}`}>
                    <div className="bars">
                      <div className="bar usd" style={{ height: `${Math.max(2, (m.USD / maxMonth) * 100)}%` }} />
                      <div className="bar ngn" style={{ height: `${Math.max(2, (m.NGN / maxMonth) * 100)}%` }} />
                    </div>
                    <span>{monthNames[m.m]}</span>
                  </div>
                ))}
              </div>
              <p className="hint">Yellow = USD · Green = NGN (shown separately, never mixed).</p>
              <div className="two-col">
                <div><h3>Revenue by category</h3>
                  {Object.entries(stats.byCat).map(([c, v]) => <p key={c} className="list-row"><span>{c}</span><strong>{v.USD ? money(v.USD, 'USD') + ' ' : ''}{v.NGN ? money(v.NGN, 'NGN') : ''}</strong></p>)}
                </div>
                <div><h3>Top products</h3>
                  {stats.top.map(([t, v]) => <p key={t} className="list-row"><span>{t} ({v.count})</span><strong>{v.USD ? money(v.USD, 'USD') + ' ' : ''}{v.NGN ? money(v.NGN, 'NGN') : ''}</strong></p>)}
                  <h3>Most checkout clicks</h3>
                  {stats.topClicks.length === 0 ? <p className="hint">No checkout clicks yet.</p> : stats.topClicks.map(([t, n]) => <p key={t} className="list-row"><span>{t}</span><strong>{n}</strong></p>)}
                </div>
              </div>
              <h3>Recent sales</h3>
              {sales.slice(0, 10).map(s => <p key={s.id} className="list-row"><span>{s.sale_date} · {s.product_title}</span><strong>{money(Number(s.amount), s.currency)}</strong></p>)}
            </>)}
        </section>
      )}

      {tab === 'products' && (
        <section>
          <h2>{editingId ? 'Edit product' : 'Add a product'}</h2>
          <p className="hint">Tip: for popular combos, create one bundle product on Selar so buyers pay once with one click.</p>
          <form className="form-grid" onSubmit={saveProduct}>
            <label>Product image<input type="file" accept="image/*" onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0])} />{uploading && <span className="hint">Uploading…</span>}</label>
            <label>…or image URL<input value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://…" /></label>
            {form.image_url && <img className="preview-img" src={form.image_url} alt="Product preview" />}
            <label>Title *<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
            <label>Category
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                <option value="__custom">＋ Custom category…</option>
              </select>
            </label>
            {form.category === '__custom' && <label>Custom category<input value={form.custom_category} onChange={e => setForm({ ...form, custom_category: e.target.value })} /></label>}
            <label>Price *<input required type="number" min="0" step="any" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label>
            <label>Currency<select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}><option value="USD">USD ($)</option><option value="NGN">NGN (₦)</option></select></label>
            <label>Old price (optional)<input type="number" min="0" step="any" value={form.old_price} onChange={e => setForm({ ...form, old_price: e.target.value })} /></label>
            <label>Badge (optional)<input value={form.badge} onChange={e => setForm({ ...form, badge: e.target.value })} placeholder="NEW / BESTSELLER" /></label>
            <label>Selar product link<input value={form.selar_url} onChange={e => setForm({ ...form, selar_url: e.target.value })} placeholder="https://selar.co/…" /></label>
            <label>Description<textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
            <label>What&apos;s inside (one per line)<textarea rows={4} value={form.whats_inside} onChange={e => setForm({ ...form, whats_inside: e.target.value })} /></label>
            <label>Rating (optional)<input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })} /></label>
            <label>Reviews count (optional)<input type="number" min="0" value={form.reviews} onChange={e => setForm({ ...form, reviews: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={form.visible} onChange={e => setForm({ ...form, visible: e.target.checked })} /> Visible on shopfront</label>
            <div className="row-gap">
              <button className="btn black" type="submit">{editingId ? 'Save changes' : 'Add product'}</button>
              {editingId && <button className="btn" type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel edit</button>}
            </div>
          </form>

          <h2>Your products ({products.length})</h2>
          <div className="table-wrap"><table>
            <thead><tr><th>Image</th><th>Title</th><th>Category</th><th>Price</th><th>Selar link</th><th>Visible</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>{p.image_url ? <img className="thumb" src={p.image_url} alt="" /> : <span className="thumb pastel" style={{ background: p.color || '#ffe3a3' }} />}</td>
                  <td>{p.title}</td><td>{p.category}</td><td>{money(p.price, p.currency)}</td>
                  <td>{p.selar_url ? <span className="ok">Connected</span> : <span className="missing">Missing</span>}</td>
                  <td><button className="btn small" onClick={() => toggleVisible(p)}>{p.visible ? 'Visible' : 'Hidden'}</button></td>
                  <td><div className="row-gap"><button className="btn small" onClick={() => editProduct(p)}>Edit</button><button className="btn small danger" onClick={() => deleteProduct(p)}>Delete</button></div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      )}

      {tab === 'sales' && (
        <section>
          <h2>Record a sale</h2>
          <p className="hint">Record each Selar sale here and your yearly analysis stays accurate. Auto-sync from Selar via its Zapier webhook is Phase 2.</p>
          <form className="form-grid" onSubmit={saveSale}>
            <label>Product
              <select value={saleForm.product_id} onChange={e => {
                const p = products.find(x => x.id === e.target.value);
                setSaleForm({ ...saleForm, product_id: e.target.value, product_title: p?.title || '', category: p?.category || '', amount: p?.price ?? '', currency: p?.currency || 'USD' });
              }}>
                <option value="">— Choose or type below —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </label>
            <label>Product title<input value={saleForm.product_title} onChange={e => setSaleForm({ ...saleForm, product_title: e.target.value })} /></label>
            <label>Amount *<input required type="number" min="0" step="any" value={saleForm.amount} onChange={e => setSaleForm({ ...saleForm, amount: e.target.value })} /></label>
            <label>Currency<select value={saleForm.currency} onChange={e => setSaleForm({ ...saleForm, currency: e.target.value })}><option value="USD">USD ($)</option><option value="NGN">NGN (₦)</option></select></label>
            <label>Date<input type="date" value={saleForm.sale_date} onChange={e => setSaleForm({ ...saleForm, sale_date: e.target.value })} /></label>
            <label>Buyer email (optional)<input type="email" value={saleForm.buyer_email} onChange={e => setSaleForm({ ...saleForm, buyer_email: e.target.value })} /></label>
            <label>Notes (optional)<input value={saleForm.notes} onChange={e => setSaleForm({ ...saleForm, notes: e.target.value })} /></label>
            <button className="btn black" type="submit">Record sale</button>
          </form>
          <h2>Sales ({sales.length})</h2>
          {sales.length === 0 ? <p className="empty">No sales recorded yet.</p> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Date</th><th>Product</th><th>Amount</th><th>Buyer</th><th></th></tr></thead>
              <tbody>{sales.map(s => (
                <tr key={s.id}><td>{s.sale_date}</td><td>{s.product_title}</td><td>{money(Number(s.amount), s.currency)}</td><td>{s.buyer_email || '—'}</td>
                <td><button className="btn small danger" onClick={() => deleteSale(s)}>Delete</button></td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
      )}
    </main>
  );
}
