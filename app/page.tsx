'use client';

import { useEffect, useState, useCallback } from 'react';

type Client = { id: string; name: string; lastColorDate: string | null };
type Product = {
  id: string; brand: string; line: string | null; shade: string;
  unit: string; color: string; stock: number; fullStock: number; threshold: number;
};
type EntryProduct = { productId: string; label: string; amount: number; unit: string };
type ColorEntry = { id: string; date: string; stylist: string; notes: string | null; products: EntryProduct[] };

const isLow = (p: Product) => p.stock <= p.threshold;

export default function Page() {
  const [tab, setTab] = useState<'entry' | 'clients' | 'inventory' | 'reorder' | 'addProduct'>('entry');
  const [stylist, setStylist] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [inventory, setInventory] = useState<Product[]>([]);
  const [viewingClient, setViewingClient] = useState<{ client: Client; entries: ColorEntry[] } | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const toast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 1800);
  };

  const loadClients = useCallback(async () => {
    const res = await fetch('/api/clients');
    setClients(await res.json());
  }, []);
  const loadInventory = useCallback(async () => {
    const res = await fetch('/api/inventory');
    setInventory(await res.json());
  }, []);

  useEffect(() => {
    setStylist(localStorage.getItem('tc-stylist-name') || '');
    loadClients();
    loadInventory();
  }, [loadClients, loadInventory]);

  const promptStylist = () => {
    const name = prompt('Your name (remembered on this phone):', stylist);
    if (name === null) return;
    setStylist(name.trim());
    localStorage.setItem('tc-stylist-name', name.trim());
  };

  const openClient = async (id: string) => {
    const res = await fetch(`/api/clients/${id}`);
    const data = await res.json();
    setViewingClient(data);
  };

  const lowCount = inventory.filter(isLow).length;

  return (
    <div id="app">
      <header className="top">
        <div className="row">
          <div>
            <p className="eyebrow">This Corner</p>
            <h1>Color Desk</h1>
          </div>
          <button className="stylist-chip" onClick={promptStylist}>{stylist || 'Set your name'}</button>
        </div>
      </header>

      <main>
        {tab === 'entry' && (
          <NewEntryTab
            stylist={stylist}
            clients={clients}
            inventory={inventory}
            onSaved={() => { loadInventory(); toast('Formula saved, stock updated'); }}
            onNeedInventory={() => setTab('inventory')}
            toast={toast}
          />
        )}
        {tab === 'clients' && !viewingClient && (
          <ClientsTab clients={clients} onOpen={openClient} />
        )}
        {tab === 'clients' && viewingClient && (
          <ClientDetail data={viewingClient} onBack={() => setViewingClient(null)} />
        )}
        {tab === 'inventory' && (
          <InventoryTab inventory={inventory} onRestock={loadInventory} onAdd={() => setTab('addProduct')} toast={toast} />
        )}
        {tab === 'addProduct' && (
          <AddProductForm onDone={() => { loadInventory(); setTab('inventory'); }} onBack={() => setTab('inventory')} toast={toast} />
        )}
        {tab === 'reorder' && (
          <ReorderTab inventory={inventory} toast={toast} />
        )}
      </main>

      <div className={`toast ${toastMsg ? 'show' : ''}`}>{toastMsg}</div>

      <nav className="tabs">
        <button className={tab === 'entry' ? 'active' : ''} onClick={() => setTab('entry')}>
          <span>✂️</span><span className="tlabel">New Entry</span>
        </button>
        <button className={tab === 'clients' ? 'active' : ''} onClick={() => { setViewingClient(null); setTab('clients'); }}>
          <span>👤</span><span className="tlabel">Clients</span>
        </button>
        <button className={tab === 'inventory' || tab === 'addProduct' ? 'active' : ''} onClick={() => setTab('inventory')}>
          <span>🧴</span><span className="tlabel">Inventory</span>
        </button>
        <button className={tab === 'reorder' ? 'active' : ''} onClick={() => setTab('reorder')}>
          <span>📋</span><span className="tlabel">Reorder</span>
          {lowCount > 0 && <span className="dot" />}
        </button>
      </nav>
    </div>
  );
}

function NewEntryTab({ stylist, clients, inventory, onSaved, onNeedInventory, toast }: {
  stylist: string; clients: Client[]; inventory: Product[];
  onSaved: () => void; onNeedInventory: () => void; toast: (m: string) => void;
}) {
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<{ productId: string; amount: string }[]>([{ productId: '', amount: '' }]);
  const [notes, setNotes] = useState('');

  if (inventory.length === 0) {
    return (
      <div className="card">
        <p className="muted">Add at least one product to Inventory before logging a formula — that&apos;s what makes the stock tracking work.</p>
        <button className="btn btn-primary" onClick={onNeedInventory}>Go to Inventory</button>
      </div>
    );
  }

  const updateRow = (idx: number, field: 'productId' | 'amount', value: string) => {
    setRows((r) => r.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const save = async () => {
    if (!stylist) { toast('Set your name first'); return; }
    if (!clientId) { toast('Select a client'); return; }
    const used = rows.filter((r) => r.productId && r.amount);
    if (used.length === 0) { toast('Add at least one product used'); return; }

    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId, stylist, date, notes,
        products: used.map((r) => ({ productId: r.productId, amount: Number(r.amount) })),
      }),
    });

    if (!res.ok) { toast('Could not save — try again'); return; }
    setRows([{ productId: '', amount: '' }]);
    setNotes('');
    onSaved();
  };

  return (
    <div className="card">
      <h3>Log a formula</h3>
      <p className="muted">Stylist: {stylist || '(tap the chip above to set your name)'}</p>

      <label>Client</label>
      <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
        <option value="">Select client…</option>
        {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {clients.length === 0 && <p className="muted" style={{ marginTop: 6 }}>No clients yet — run a Square sync to bring your customers in.</p>}

      <label>Date</label>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />

      <label>Products used</label>
      {rows.map((row, idx) => (
        <div className="product-row" key={idx}>
          <select value={row.productId} onChange={(e) => updateRow(idx, 'productId', e.target.value)}>
            <option value="">Select product…</option>
            {inventory.map((p) => (
              <option key={p.id} value={p.id}>{p.brand} {p.line || ''} — {p.shade}</option>
            ))}
          </select>
          <input type="number" step="0.1" min="0" placeholder="amt" value={row.amount}
            onChange={(e) => updateRow(idx, 'amount', e.target.value)} />
          <button className="btn btn-small" onClick={() => setRows((r) => r.filter((_, i) => i !== idx))}>✕</button>
        </div>
      ))}
      <button className="btn btn-ghost btn-small" onClick={() => setRows((r) => [...r, { productId: '', amount: '' }])}>
        + Add product
      </button>

      <label>Formula notes</label>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Developer volume, timing, technique, toner..." />

      <button className="btn btn-primary" onClick={save}>Save formula &amp; update stock</button>
    </div>
  );
}

function ClientsTab({ clients, onOpen }: { clients: Client[]; onOpen: (id: string) => void }) {
  if (clients.length === 0) {
    return (
      <div className="empty">
        <div className="glyph">👤</div>
        <p>No clients yet. Clients are synced in automatically from Square.</p>
      </div>
    );
  }
  return (
    <>
      <div className="section-title">Clients ({clients.length})</div>
      <div className="card" style={{ padding: '4px 16px' }}>
        {clients.map((c) => (
          <div className="client-item" key={c.id} onClick={() => onOpen(c.id)}>
            <div className="name">{c.name}</div>
            <div className="meta">{c.lastColorDate ? `Last color: ${new Date(c.lastColorDate).toISOString().slice(0, 10)}` : 'No formulas logged yet'}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function ClientDetail({ data, onBack }: { data: { client: Client; entries: ColorEntry[] }; onBack: () => void }) {
  const { client, entries } = data;
  return (
    <>
      <div className="backbar"><button onClick={onBack}>← Clients</button></div>
      <div className="card">
        <h3>{client.name}</h3>
        <p className="muted">{entries.length} formula{entries.length === 1 ? '' : 's'} on file</p>
      </div>
      {entries.length === 0 ? (
        <div className="empty"><p>No formulas logged for this client yet.</p></div>
      ) : (
        <div className="card">
          {entries.map((f) => (
            <div className="formula-entry" key={f.id}>
              <div className="top"><span>{new Date(f.date).toISOString().slice(0, 10)}</span><span>{f.stylist}</span></div>
              <div>{f.products.map((p) => `${p.label} — ${p.amount}${p.unit}`).join(', ')}</div>
              {f.notes && <div className="notes">&quot;{f.notes}&quot;</div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function InventoryTab({ inventory, onRestock, onAdd, toast }: {
  inventory: Product[]; onRestock: () => void; onAdd: () => void; toast: (m: string) => void;
}) {
  const restock = async (p: Product) => {
    const amt = prompt(`Add how many ${p.unit} to ${p.brand} ${p.shade}?`, '');
    if (amt === null || isNaN(Number(amt)) || Number(amt) <= 0) return;
    const res = await fetch(`/api/inventory/${p.id}/restock`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: Number(amt) }),
    });
    if (res.ok) { toast('Stock updated'); onRestock(); } else { toast('Could not update stock'); }
  };

  return (
    <>
      <div className="section-title">Inventory ({inventory.length})</div>
      <div className="card" style={{ padding: '4px 16px' }}>
        {inventory.length === 0 ? (
          <div className="empty"><div className="glyph">🧴</div><p>No products yet. Add your first one below.</p></div>
        ) : inventory.map((p) => {
          const pct = Math.max(0, Math.min(100, (p.stock / (p.fullStock || p.stock || 1)) * 100));
          return (
            <div className="inv-item" key={p.id}>
              <div className="swatch">
                <div className="fill" style={{ background: `conic-gradient(${p.color} ${pct}%, #e9e2d6 0)` }} />
                <div className="core" style={{ background: p.color }} />
              </div>
              <div className="info">
                <div className="name">{p.brand} {p.line || ''}</div>
                <div className="meta">{p.shade}{isLow(p) && <span className="low-tag">Low</span>}</div>
              </div>
              <div className="stock">
                {p.stock}{p.unit}<br />
                <button className="btn btn-small btn-ghost" style={{ marginTop: 4 }} onClick={() => restock(p)}>Restock</button>
              </div>
            </div>
          );
        })}
      </div>
      <button className="btn btn-ghost btn-small" onClick={onAdd}>+ Add product</button>
    </>
  );
}

function AddProductForm({ onDone, onBack, toast }: { onDone: () => void; onBack: () => void; toast: (m: string) => void }) {
  const [brand, setBrand] = useState('');
  const [line, setLine] = useState('');
  const [shade, setShade] = useState('');
  const [unit, setUnit] = useState('oz');
  const [color, setColor] = useState('#B5613F');
  const [stock, setStock] = useState('');
  const [threshold, setThreshold] = useState('');

  const save = async () => {
    if (!brand || !shade) { toast('Brand and shade are required'); return; }
    const res = await fetch('/api/inventory', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand, line, shade, unit, color, stock: Number(stock) || 0, threshold: Number(threshold) || 0 }),
    });
    if (res.ok) { toast('Product added'); onDone(); } else { toast('Could not add product'); }
  };

  return (
    <>
      <div className="backbar"><button onClick={onBack}>← Inventory</button></div>
      <div className="card">
        <h3>Add product</h3>
        <label>Brand</label>
        <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Redken, Wella" />
        <label>Line (optional)</label>
        <input type="text" value={line} onChange={(e) => setLine(e.target.value)} placeholder="e.g. Color Gels, Koleston" />
        <label>Shade / code</label>
        <input type="text" value={shade} onChange={(e) => setShade(e.target.value)} placeholder="e.g. 6NA, 7/1" />
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label>Unit</label>
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="oz">oz</option><option value="g">g</option><option value="ml">ml</option>
              <option value="tube">tube</option><option value="bottle">bottle</option>
            </select>
          </div>
          <div>
            <label>Swatch color</label>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </div>
        </div>
        <label>Current stock</label>
        <input type="number" step="0.1" min="0" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="0" />
        <label>Reorder threshold</label>
        <input type="number" step="0.1" min="0" value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="0" />
        <button className="btn btn-primary" onClick={save}>Add to inventory</button>
      </div>
    </>
  );
}

function ReorderTab({ inventory, toast }: { inventory: Product[]; toast: (m: string) => void }) {
  const low = inventory.filter(isLow);

  const copyList = () => {
    const text = 'This Corner — Reorder List\n' + low.map((p) => `- ${p.brand} ${p.line || ''} ${p.shade}: ${p.stock}${p.unit} left (need to restock)`).join('\n');
    navigator.clipboard?.writeText(text).then(() => toast('Copied to clipboard')).catch(() => toast('Could not copy'));
  };

  if (low.length === 0) {
    return <div className="empty"><div className="glyph">✅</div><p>Nothing needs reordering right now.</p></div>;
  }

  return (
    <>
      <div className="section-title">Needs reordering ({low.length})</div>
      <div className="card" style={{ padding: '4px 16px' }}>
        {low.map((p) => (
          <div className="inv-item" key={p.id}>
            <div className="swatch"><div className="core" style={{ background: p.color }} /></div>
            <div className="info">
              <div className="name">{p.brand} {p.line || ''} — {p.shade}</div>
              <div className="meta">{p.stock}{p.unit} left · threshold {p.threshold}{p.unit}</div>
            </div>
          </div>
        ))}
      </div>
      <button className="btn btn-ghost btn-small" onClick={copyList}>Copy list for ordering</button>
    </>
  );
}
