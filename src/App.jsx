import { useState, useRef, useCallback } from "react";

const PLATFORMS = [
  { id: "ebay",       name: "eBay",       color: "#E53238", hasApi: true,  fields: ["condition","brand","category","shippingWeight"] },
  { id: "poshmark",   name: "Poshmark",   color: "#CC0033", hasApi: false, fields: ["brand","originalPrice","condition","category"] },
  { id: "vinted",     name: "Vinted",     color: "#007F5B", hasApi: false, fields: ["brand","condition","color"] },
  { id: "depop",      name: "Depop",      color: "#FF2300", hasApi: false, fields: ["brand","condition","color","hashtags"] },
  { id: "mercari",    name: "Mercari",    color: "#E6332A", hasApi: false, fields: ["condition","shippingWeight","category"] },
  { id: "etsy",       name: "Etsy",       color: "#F1641E", hasApi: true,  fields: ["tags","materials","shippingWeight"] },
  { id: "grailed",    name: "Grailed",    color: "#A0A0A0", hasApi: false, fields: ["brand","condition","color","size","category","hashtags"] },
  { id: "shopify",    name: "Shopify",    color: "#96BF48", hasApi: true,  fields: ["brand","category","materials","shippingWeight","originalPrice"] },
  { id: "esexymale",  name: "eSexymale",  color: "#8B1A4A", hasApi: false, fields: ["brand","condition","color","material"] },
];

const CONDITIONS = ["New with tags","New without tags","Like new","Good","Fair","Poor"];
const GRAILED_CONDITIONS = ["is_new","excellent","good","fair"];

const SIZE_PRESETS = {
  apparel: ["XS","S","M","L","XL","XXL","XXXL"],
  numeric: ["28","30","32","34","36","38","40"],
  shoe:    ["6","7","8","9","10","11","12","13"],
  custom:  [],
};

const COLORS = ["Black","White","Red","Pink","Blue","Navy","Green","Yellow","Orange","Purple","Brown","Grey","Beige","Multi"];

// ── Helpers ──────────────────────────────────────────────────────────────────

function generateHashtags(form) {
  const parts = [form.brand, form.color, form.category, "forsale", "vintage"].filter(Boolean);
  return parts.map(p => `#${p.toLowerCase().replace(/\s+/g,"")}`).join(" ");
}

function buildListing(platform, form) {
  const sizeStr   = form.sizes.join(" / ") || "One size";
  const photoNote = form.photos.length > 0 ? `${form.photos.length} photo(s) attached` : "No photos uploaded";

  const base = {
    title:     form.title       || "—",
    description: form.description || "—",
    price:     form.price ? `$${form.price}` : "—",
    sizes:     sizeStr,
    color:     form.color       || "—",
    brand:     form.brand       || "—",
    condition: form.condition   || "—",
    photos:    photoNote,
  };

  const extras = {
    ebay: {
      category:        form.category       || "—",
      shippingWeight:  form.shippingWeight ? `${form.shippingWeight} lbs` : "—",
      conditionNote:   "Map to eBay condition ID before submitting",
    },
    poshmark: {
      originalPrice:   form.originalPrice ? `$${form.originalPrice}` : "—",
      department:      form.department     || "—",
    },
    vinted: {
      shippingCountry: "US",
    },
    depop: {
      hashtags: form.hashtags || generateHashtags(form),
    },
    mercari: {
      shippingWeight: form.shippingWeight ? `${form.shippingWeight} lbs` : "—",
      category:       form.category       || "—",
    },
    etsy: {
      tags:           form.tags || generateHashtags(form),
      materials:      form.materials      || "—",
      processingTime: "1–3 business days",
    },
    grailed: {
      category:   form.category  || "—",
      hashtags:   form.hashtags  || generateHashtags(form),
      grailedCondition: form.condition === "New with tags" ? "is_new"
                      : form.condition === "Like new"      ? "excellent"
                      : form.condition === "Good"          ? "good"
                      : form.condition === "Fair"          ? "fair" : "good",
      note: "Post under Menswear › appropriate sub-category",
    },
    shopify: {
      vendor:       form.brand       || "—",
      productType:  form.category    || "—",
      tags:         form.tags || generateHashtags(form),
      compareAtPrice: form.originalPrice ? `$${form.originalPrice}` : "—",
      materials:    form.materials   || "—",
      weight:       form.shippingWeight ? `${form.shippingWeight} lbs` : "—",
      inventory:    "1",
      status:       "active",
    },
    esexymale: {
      material:    form.materials || "—",
      audience:    "Men / Gay market",
      specialNote: "Follow eSexymale category guidelines",
    },
  };

  return { ...base, ...extras[platform.id] };
}

// ── Sub-components ────────────────────────────────────────────────────────────

function PhotoUpload({ photos, setPhotos }) {
  const inputRef = useRef();
  const handleFiles = (e) => {
    const files = Array.from(e.target.files);
    const remaining = 3 - photos.length;
    files.slice(0, remaining).forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => setPhotos(prev => [...prev, { url: ev.target.result, name: file.name }]);
      reader.readAsDataURL(file);
    });
  };
  const remove = i => setPhotos(prev => prev.filter((_,idx) => idx !== i));
  return (
    <div>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:8 }}>
        {photos.map((p,i) => (
          <div key={i} style={{ position:"relative", width:90, height:90 }}>
            <img src={p.url} alt="" style={{ width:90, height:90, objectFit:"cover", borderRadius:8, border:"2px solid #333" }} />
            <button onClick={() => remove(i)} style={{ position:"absolute", top:-6, right:-6, background:"#e53", color:"#fff", border:"none", borderRadius:"50%", width:20, height:20, cursor:"pointer", fontSize:11, fontWeight:"bold", lineHeight:"20px", padding:0 }}>×</button>
          </div>
        ))}
        {photos.length < 3 && (
          <div onClick={() => inputRef.current.click()} style={{ width:90, height:90, border:"2px dashed #555", borderRadius:8, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", cursor:"pointer", color:"#888", fontSize:11, gap:4 }}>
            <span style={{ fontSize:24, lineHeight:1 }}>+</span>
            <span>Add photo</span>
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleFiles} style={{ display:"none" }} />
      <p style={{ fontSize:11, color:"#666", margin:0 }}>Up to 3 photos. First photo = cover image.</p>
    </div>
  );
}

function SizeSelector({ sizes, setSizes }) {
  const [preset, setPreset] = useState("apparel");
  const [custom, setCustom] = useState("");
  const opts = preset === "custom" ? [] : SIZE_PRESETS[preset];
  const toggle = s => setSizes(prev => prev.includes(s) ? prev.filter(x => x !== s) : prev.length < 4 ? [...prev, s] : prev);
  const addCustom = () => {
    const v = custom.trim();
    if (v && !sizes.includes(v) && sizes.length < 4) { setSizes(prev => [...prev, v]); setCustom(""); }
  };
  return (
    <div>
      <div style={{ display:"flex", gap:6, marginBottom:8, flexWrap:"wrap" }}>
        {["apparel","numeric","shoe","custom"].map(p => (
          <button key={p} onClick={() => setPreset(p)} style={{ padding:"3px 10px", borderRadius:20, border:"1px solid #444", background: preset===p ? "#c8a96e" : "#1e1e1e", color: preset===p ? "#111" : "#aaa", cursor:"pointer", fontSize:12, fontWeight: preset===p ? 700 : 400 }}>
            {p.charAt(0).toUpperCase()+p.slice(1)}
          </button>
        ))}
      </div>
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:8 }}>
        {opts.map(s => (
          <button key={s} onClick={() => toggle(s)} style={{ padding:"4px 12px", borderRadius:6, border:`1px solid ${sizes.includes(s)?"#c8a96e":"#444"}`, background: sizes.includes(s) ? "#c8a96e22" : "#1e1e1e", color: sizes.includes(s) ? "#c8a96e" : "#888", cursor:"pointer", fontSize:13 }}>{s}</button>
        ))}
      </div>
      {preset === "custom" && (
        <div style={{ display:"flex", gap:6 }}>
          <input value={custom} onChange={e=>setCustom(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addCustom()} placeholder="e.g. One Size, 2XL..." style={{ flex:1, padding:"6px 10px", background:"#1e1e1e", border:"1px solid #444", borderRadius:6, color:"#fff", fontSize:13 }} />
          <button onClick={addCustom} style={{ padding:"6px 14px", background:"#c8a96e", color:"#111", border:"none", borderRadius:6, cursor:"pointer", fontWeight:700 }}>Add</button>
        </div>
      )}
      {sizes.length > 0 && (
        <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
          {sizes.map(s => (
            <span key={s} style={{ background:"#c8a96e22", border:"1px solid #c8a96e", color:"#c8a96e", borderRadius:6, padding:"2px 10px", fontSize:13 }}>
              {s} <span onClick={() => setSizes(p => p.filter(x=>x!==s))} style={{ cursor:"pointer", marginLeft:4, opacity:0.7 }}>×</span>
            </span>
          ))}
        </div>
      )}
      <p style={{ fontSize:11, color:"#666", margin:"6px 0 0" }}>Select up to 4 sizes.</p>
    </div>
  );
}

function PlatformCard({ platform, form, rawForm, shopifyCreds, enabled, onToggle }) {
  const [copied, setCopied] = useState(false);
  const [publishState, setPublishState] = useState("idle"); // idle | publishing | done | error
  const [publishMsg, setPublishMsg] = useState("");
  const listing = buildListing(platform, form);
  const text = Object.entries(listing)
    .map(([k,v]) => `${k.replace(/([A-Z])/g," $1").trim()}: ${v}`)
    .join("\n");
  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(()=>setCopied(false),1800); };

  // Real publish for API-enabled platforms (Shopify, eBay, Etsy)
  const publish = async () => {
    setPublishState("publishing"); setPublishMsg("");
    try {
      const headers = { "Content-Type": "application/json" };
      // Shopify needs store creds passed through; eBay/Etsy use server-side OAuth
      if (platform.id === "shopify") {
        const creds = shopifyCreds || {};
        if (creds.store) headers["X-Shopify-Store"] = creds.store;
        if (creds.token) headers["X-Shopify-Token"] = creds.token;
      }
      const res = await fetch(`${API_ROOT}/${platform.id}/publish`, {
        method: "POST",
        headers,
        body: JSON.stringify(rawForm),
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(data.error || data.note || `Publish failed (${res.status})`);
      }
      setPublishState("done");
      setPublishMsg(data.url ? `Live → ${data.url}` : (data.note || "Published!"));
    } catch (e) {
      setPublishState("error");
      // eBay/Etsy will say "not connected" — surface a connect hint
      setPublishMsg(e.message);
    }
  };

  const needsConnect = publishState === "error" && /not connected|reconnect/i.test(publishMsg);

  return (
    <div style={{ background:"#141414", border:`1px solid ${enabled ? platform.color : "#2a2a2a"}`, borderRadius:10, overflow:"hidden", transition:"border-color 0.2s" }}>
      <div style={{ background: enabled ? `${platform.color}18` : "#1a1a1a", padding:"10px 14px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:10, height:10, borderRadius:"50%", background:platform.color }} />
          <span style={{ fontWeight:700, color: enabled ? "#fff" : "#555", fontSize:14, letterSpacing:0.5 }}>{platform.name}</span>
          {platform.hasApi
            ? <span style={{ fontSize:9, fontWeight:700, color:platform.color, border:`1px solid ${platform.color}55`, borderRadius:4, padding:"1px 5px", letterSpacing:0.5 }}>API</span>
            : <span style={{ fontSize:9, fontWeight:600, color:"#555", border:"1px solid #333", borderRadius:4, padding:"1px 5px", letterSpacing:0.5 }}>COPY</span>}
        </div>
        <label style={{ display:"flex", alignItems:"center", gap:6, cursor:"pointer" }}>
          <div style={{ position:"relative", width:36, height:20 }}>
            <input type="checkbox" checked={enabled} onChange={onToggle} style={{ opacity:0, width:0, height:0, position:"absolute" }} />
            <div style={{ position:"absolute", inset:0, background: enabled ? platform.color : "#333", borderRadius:20, transition:"background 0.2s" }} />
            <div style={{ position:"absolute", top:2, left: enabled ? 18 : 2, width:16, height:16, background:"#fff", borderRadius:"50%", transition:"left 0.2s" }} />
          </div>
        </label>
      </div>
      {enabled && (
        <div style={{ padding:"12px 14px" }}>
          <div style={{ background:"#0d0d0d", borderRadius:6, padding:10, fontSize:12, color:"#aaa", lineHeight:1.7, fontFamily:"monospace", maxHeight:180, overflowY:"auto", whiteSpace:"pre-wrap" }}>{text}</div>

          <div style={{ display:"flex", gap:8, marginTop:8 }}>
            <button onClick={copy} style={{ flex: platform.hasApi ? "0 0 auto" : 1, padding:"7px 14px", background: copied ? "#2a5a2a" : "#222", color: copied ? "#7dba7d" : "#aaa", border:`1px solid ${copied?"#2a5a2a":"#333"}`, borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:600, transition:"all 0.2s" }}>
              {copied ? "✓ Copied!" : "Copy"}
            </button>

            {platform.hasApi && (
              needsConnect ? (
                <a href={`${API_ROOT}/${platform.id}/auth`} target="_blank" rel="noreferrer"
                  style={{ flex:1, textAlign:"center", padding:"7px 0", background:platform.color, color:"#111", borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:700, textDecoration:"none" }}>
                  Connect {platform.name} →
                </a>
              ) : (
                <button onClick={publish} disabled={publishState==="publishing"}
                  style={{ flex:1, padding:"7px 0", background: publishState==="done" ? "#2a5a2a" : publishState==="error" ? "#5a2a2a" : platform.color, color: publishState==="done"||publishState==="error" ? "#fff" : "#111", border:"none", borderRadius:6, cursor: publishState==="publishing"?"default":"pointer", fontSize:12, fontWeight:700 }}>
                  {publishState==="publishing" ? "Publishing…" : publishState==="done" ? "✓ Published" : publishState==="error" ? "Retry" : "Publish"}
                </button>
              )
            )}
          </div>

          {publishMsg && (
            <p style={{ fontSize:11, margin:"8px 0 0", color: publishState==="done" ? "#7dba7d" : "#d88", lineHeight:1.5, wordBreak:"break-all" }}>
              {publishMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Shopify Import Panel ──────────────────────────────────────────────────────

// Point this at your running proxy server (Railway URL in production)
const API_ROOT   = "http://localhost:3001/api";
const PROXY_BASE = `${API_ROOT}/shopify`;

function ShopifyImport({ onImport, onCreds }) {
  const [open, setOpen]         = useState(false);
  const [storeUrl, setStoreUrl] = useState("");
  const [token, setToken]       = useState("");
  const [storeInfo, setStoreInfo] = useState(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch]     = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [selected, setSelected] = useState(null);
  const [totalCount, setTotalCount] = useState(null);

  // Headers sent to the proxy — proxy forwards them to Shopify
  const proxyHeaders = (extra = {}) => ({
    "Content-Type":     "application/json",
    "X-Shopify-Store":  storeUrl.trim().replace(/^https?:\/\//,"").replace(/\/+$/,""),
    "X-Shopify-Token":  token.trim(),
    ...extra,
  });

  const fetchProducts = async (titleFilter = "") => {
    setLoading(true); setError(""); setProducts([]); setStoreInfo(null); setTotalCount(null);
    try {
      // 1. Store info
      const storeRes = await fetch(`${PROXY_BASE}/store`, { headers: proxyHeaders() });
      if (!storeRes.ok) {
        const body = await storeRes.json().catch(() => ({}));
        throw new Error(body.error || `Proxy error ${storeRes.status} — is the proxy server running on port 3001?`);
      }
      const { store } = await storeRes.json();
      setStoreInfo(store);
      // Share creds with parent so publish buttons can reuse them
      if (onCreds) onCreds({
        store: storeUrl.trim().replace(/^https?:\/\//,"").replace(/\/+$/,""),
        token: token.trim(),
      });

      // 2. Product count
      const countRes = await fetch(`${PROXY_BASE}/products-count`, { headers: proxyHeaders() });
      if (countRes.ok) { const { count } = await countRes.json(); setTotalCount(count); }

      // 3. Products
      const params = new URLSearchParams({ limit: 20 });
      if (titleFilter) params.set("title", titleFilter);
      const prodRes = await fetch(`${PROXY_BASE}/products?${params}`, { headers: proxyHeaders() });
      if (!prodRes.ok) {
        const body = await prodRes.json().catch(() => ({}));
        throw new Error(body.error || `Failed to fetch products (${prodRes.status})`);
      }
      const { products: prods } = await prodRes.json();
      setProducts(prods || []);
      if (!prods?.length) setError(titleFilter ? `No products matching "${titleFilter}"` : "No active products found in store.");
    } catch(e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const importProduct = (product) => {
    onImport({
      title:          product.title         || "",
      description:    product.description   || "",
      price:          product.price         || "",
      originalPrice:  product.originalPrice || "",
      brand:          product.brand         || "",
      category:       product.category      || "",
      tags:           product.tags          || "",
      hashtags:       product.hashtags      || "",
      materials:      product.materials     || "",
      color:          product.color         || "",
      condition:      product.condition     || "New with tags",
      shippingWeight: product.shippingWeight || "",
      department:     product.department    || "",
    },
    product.sizes || [],
    (product.images || []).slice(0, 3));
    setOpen(false);
    setSelected(null);
  };

  if (!open) return (
    <button onClick={() => setOpen(true)} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"10px 14px", background:"#0f1a0f", border:"1px solid #96BF4855", borderRadius:8, color:"#96BF48", cursor:"pointer", fontSize:13, fontWeight:600 }}>
      <span style={{ fontSize:16 }}>⬇</span> Import from Shopify Store
    </button>
  );

  return (
    <div style={{ background:"#0f1a0f", border:"1px solid #96BF4855", borderRadius:8, padding:16, marginBottom:4 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <span style={{ color:"#96BF48", fontWeight:700, fontSize:13 }}>⬇ Shopify Import</span>
        <button onClick={() => setOpen(false)} style={{ background:"none", border:"none", color:"#666", cursor:"pointer", fontSize:16 }}>×</button>
      </div>

      {/* Store info banner */}
      {storeInfo && (
        <div style={{ background:"#1a2e1a", border:"1px solid #96BF4822", borderRadius:6, padding:"8px 12px", marginBottom:10, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ color:"#96BF48", fontSize:12, fontWeight:700 }}>✓ {storeInfo.name}</span>
          <span style={{ color:"#555", fontSize:11 }}>{storeInfo.domain} · {storeInfo.currency} {totalCount !== null ? `· ${totalCount} products` : ""}</span>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:10 }}>
        <input
          value={storeUrl} onChange={e=>setStoreUrl(e.target.value)}
          placeholder="mystore.myshopify.com"
          style={{ padding:"7px 10px", background:"#1a1a1a", border:"1px solid #333", borderRadius:6, color:"#e8e8e8", fontSize:13, outline:"none" }}
        />
        <input
          value={token} onChange={e=>setToken(e.target.value)} type="password"
          placeholder="Admin API access token (shpat_...)"
          style={{ padding:"7px 10px", background:"#1a1a1a", border:"1px solid #333", borderRadius:6, color:"#e8e8e8", fontSize:13, outline:"none" }}
        />
        <button onClick={() => fetchProducts()} disabled={loading || !storeUrl || !token} style={{ padding:"8px 0", background: loading ? "#1a1a1a" : "#96BF48", color: loading ? "#555" : "#111", border:"none", borderRadius:6, cursor: loading ? "default" : "pointer", fontWeight:700, fontSize:13 }}>
          {loading ? "Connecting…" : storeInfo ? "Refresh Products" : "Connect & Fetch Products"}
        </button>
      </div>

      {/* Search bar — shown after first successful fetch */}
      {products.length > 0 && (
        <div style={{ display:"flex", gap:6, marginBottom:10 }}>
          <input
            value={search} onChange={e=>setSearch(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&fetchProducts(search)}
            placeholder="Search by title…"
            style={{ flex:1, padding:"6px 10px", background:"#111", border:"1px solid #2a3a2a", borderRadius:6, color:"#e8e8e8", fontSize:12, outline:"none" }}
          />
          <button onClick={()=>fetchProducts(search)} style={{ padding:"6px 12px", background:"#1a2e1a", border:"1px solid #96BF4844", borderRadius:6, color:"#96BF48", cursor:"pointer", fontSize:12, fontWeight:600 }}>Search</button>
          {search && <button onClick={()=>{ setSearch(""); fetchProducts(""); }} style={{ padding:"6px 10px", background:"none", border:"1px solid #333", borderRadius:6, color:"#666", cursor:"pointer", fontSize:12 }}>Clear</button>}
        </div>
      )}

      {error && <p style={{ color:"#e55", fontSize:11, lineHeight:1.5, margin:"0 0 8px" }}>{error}</p>}

      {products.length > 0 && (
        <div>
          <p style={{ fontSize:11, color:"#96BF48", margin:"0 0 8px", fontWeight:700 }}>
            {products.length} PRODUCT{products.length!==1?"S":""} — SELECT ONE TO IMPORT
          </p>
          <div style={{ display:"flex", flexDirection:"column", gap:6, maxHeight:220, overflowY:"auto" }}>
            {products.map(p => (
              <div key={p.shopifyProductId || p.title} onClick={() => setSelected(p)}
                style={{ display:"flex", gap:10, alignItems:"center", padding:"8px 10px", background: selected?.shopifyProductId===p.shopifyProductId ? "#1a2e1a" : "#111", border:`1px solid ${selected?.shopifyProductId===p.shopifyProductId ? "#96BF48" : "#222"}`, borderRadius:6, cursor:"pointer" }}>
                {/* images is now [{url, name}] from the proxy */}
                {p.images?.[0]?.url && (
                  <img src={p.images[0].url} alt={p.images[0].name} style={{ width:42, height:42, objectFit:"cover", borderRadius:4, flexShrink:0 }} />
                )}
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:13, color:"#e8e8e8", fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.title}</div>
                  <div style={{ fontSize:11, color:"#666" }}>
                    {p.category && `${p.category} · `}${p.price ? `$${p.price}` : "—"}
                    {p.sizes?.length ? ` · ${p.sizes.join("/")}` : ""}
                  </div>
                </div>
                {selected?.shopifyProductId===p.shopifyProductId && (
                  <span style={{ marginLeft:"auto", color:"#96BF48", fontSize:14, flexShrink:0 }}>✓</span>
                )}
              </div>
            ))}
          </div>
          {selected && (
            <button onClick={() => importProduct(selected)} style={{ marginTop:10, width:"100%", padding:"9px 0", background:"#96BF48", color:"#111", border:"none", borderRadius:6, cursor:"pointer", fontWeight:700, fontSize:13 }}>
              Import "{selected.title}" →
            </button>
          )}
        </div>
      )}

      <p style={{ fontSize:10, color:"#444", margin:"10px 0 0", lineHeight:1.6 }}>
        Requires a Shopify Custom App with <strong style={{ color:"#555" }}>read_products</strong> scope.<br/>
        Shopify Admin → Apps → Develop apps → Create app → Configure scopes → Install → copy token.<br/>
        Proxy must be running: <code style={{ color:"#555" }}>npm start</code> in the crosslist-backend folder.
      </p>
    </div>
  );
}

// ── Field primitives ──────────────────────────────────────────────────────────

const FIELD = ({ label, children, hint }) => (
  <div style={{ marginBottom:18 }}>
    <label style={{ display:"block", fontSize:11, fontWeight:700, color:"#c8a96e", letterSpacing:1.2, textTransform:"uppercase", marginBottom:6 }}>{label}</label>
    {children}
    {hint && <p style={{ fontSize:11, color:"#555", margin:"4px 0 0" }}>{hint}</p>}
  </div>
);

const INPUT = (props) => (
  <input {...props} style={{ width:"100%", padding:"8px 12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:7, color:"#e8e8e8", fontSize:14, boxSizing:"border-box", outline:"none", ...props.style }} />
);

const SELECT = ({ value, onChange, options }) => (
  <select value={value} onChange={onChange} style={{ width:"100%", padding:"8px 12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:7, color:"#e8e8e8", fontSize:14, outline:"none" }}>
    <option value="">Select…</option>
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
);

const TEXTAREA = (props) => (
  <textarea {...props} style={{ width:"100%", padding:"8px 12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:7, color:"#e8e8e8", fontSize:14, boxSizing:"border-box", outline:"none", resize:"vertical", minHeight:80, ...props.style }} />
);

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [photos, setPhotos] = useState([]);
  const [sizes,  setSizes]  = useState([]);
  const [enabledPlatforms, setEnabledPlatforms] = useState({ ebay:true, poshmark:true, depop:true, grailed:true, shopify:true });
  const [form, setForm] = useState({
    title:"", description:"", price:"", originalPrice:"", brand:"",
    condition:"", color:"", category:"", department:"", shippingWeight:"",
    hashtags:"", tags:"", materials:"",
  });

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const togglePlatform = id => setEnabledPlatforms(p => ({ ...p, [id]: !p[id] }));

  // Shopify store creds captured on connect — reused by publish buttons
  const [shopifyCreds, setShopifyCreds] = useState({ store: "", token: "" });

  const handleShopifyImport = useCallback((importedForm, importedSizes, importedPhotos) => {
    setForm(prev => ({ ...prev, ...importedForm }));
    if (importedSizes.length)  setSizes(importedSizes);
    if (importedPhotos.length) setPhotos(importedPhotos);
  }, []);

  const fullForm   = { ...form, photos, sizes };
  // rawForm is the shape the backend publish endpoints expect
  const rawForm    = {
    ...form,
    sizes,
    images: photos.map(p => ({ url: p.url, name: p.name })),
  };
  const activeCount = Object.values(enabledPlatforms).filter(Boolean).length;

  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", color:"#e8e8e8", fontFamily:"'Inter','Helvetica Neue',sans-serif" }}>

      {/* Header */}
      <div style={{ borderBottom:"1px solid #1e1e1e", padding:"18px 24px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div>
          <h1 style={{ margin:0, fontSize:20, fontWeight:800, letterSpacing:-0.5, color:"#fff" }}>
            <span style={{ color:"#c8a96e" }}>✦</span> CrossList
          </h1>
          <p style={{ margin:"2px 0 0", fontSize:12, color:"#555" }}>List once. Publish everywhere.</p>
        </div>
        <div style={{ background:"#1a1a1a", border:"1px solid #2a2a2a", borderRadius:8, padding:"6px 14px", fontSize:12, color:"#c8a96e", fontWeight:700 }}>
          {activeCount} platform{activeCount!==1?"s":""} active
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:0, maxWidth:1300, margin:"0 auto" }}>

        {/* LEFT: Form */}
        <div style={{ padding:24, borderRight:"1px solid #1a1a1a", overflowY:"auto", maxHeight:"calc(100vh - 65px)" }}>
          <p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Fill in your listing once — or import directly from your Shopify store.</p>

          {/* Shopify Import */}
          <div style={{ marginBottom:20 }}>
            <ShopifyImport onImport={handleShopifyImport} onCreds={setShopifyCreds} />
          </div>

          <div style={{ borderTop:"1px solid #1e1e1e", paddingTop:20 }}>

            <FIELD label="Photos (up to 3)">
              <PhotoUpload photos={photos} setPhotos={setPhotos} />
            </FIELD>

            <FIELD label="Listing Title">
              <INPUT value={form.title} onChange={set("title")} placeholder="e.g. Vintage Levi's 501 Jeans — Black W32 L30" />
            </FIELD>

            <FIELD label="Description">
              <TEXTAREA value={form.description} onChange={set("description")} placeholder="Describe the item: fit, fabric, any flaws, measurements…" rows={4} />
            </FIELD>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
              <FIELD label="Listing Price ($)">
                <INPUT type="number" value={form.price} onChange={set("price")} placeholder="29.99" />
              </FIELD>
              <FIELD label="Original / Compare Price ($)" hint="Poshmark & Shopify">
                <INPUT type="number" value={form.originalPrice} onChange={set("originalPrice")} placeholder="89.99" />
              </FIELD>
            </div>

            <FIELD label="Brand / Maker">
              <INPUT value={form.brand} onChange={set("brand")} placeholder="e.g. Levi's, Calvin Klein, Handmade…" />
            </FIELD>

            <FIELD label="Sizes (up to 4)">
              <SizeSelector sizes={sizes} setSizes={setSizes} />
            </FIELD>

            <FIELD label="Color">
              <SELECT value={form.color} onChange={set("color")} options={COLORS} />
            </FIELD>

            <FIELD label="Condition">
              <SELECT value={form.condition} onChange={set("condition")} options={CONDITIONS} />
            </FIELD>

            <FIELD label="Category / Product Type">
              <INPUT value={form.category} onChange={set("category")} placeholder="e.g. Men's Jeans, Swimwear, Accessories…" />
            </FIELD>

            <FIELD label="Materials" hint="Etsy, Shopify & eSexymale">
              <INPUT value={form.materials} onChange={set("materials")} placeholder="e.g. 100% Cotton, Leather, Spandex blend…" />
            </FIELD>

            <FIELD label="Shipping Weight (lbs)" hint="eBay, Mercari & Shopify">
              <INPUT type="number" value={form.shippingWeight} onChange={set("shippingWeight")} placeholder="0.5" />
            </FIELD>

            <FIELD label="Hashtags / Tags" hint="Depop, Grailed & Etsy — auto-generated if blank">
              <INPUT value={form.hashtags} onChange={set("hashtags")} placeholder="#vintage #menswear #levi…" />
            </FIELD>

          </div>
        </div>

        {/* RIGHT: Platform cards */}
        <div style={{ padding:24, overflowY:"auto", maxHeight:"calc(100vh - 65px)" }}>
          <p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Toggle platforms on/off and copy your ready-to-paste listing text.</p>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {PLATFORMS.map(p => (
              <PlatformCard key={p.id} platform={p} form={fullForm} rawForm={rawForm} shopifyCreds={shopifyCreds} enabled={!!enabledPlatforms[p.id]} onToggle={() => togglePlatform(p.id)} />
            ))}
          </div>
          <div style={{ marginTop:20, padding:14, background:"#111", border:"1px solid #222", borderRadius:8 }}>
            <p style={{ fontSize:11, color:"#555", margin:0, lineHeight:1.7 }}>
              <strong style={{ color:"#c8a96e" }}>Phase 2:</strong> Direct API publishing — one-click post to each platform. Requires OAuth credentials per site. Ready when you are.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
