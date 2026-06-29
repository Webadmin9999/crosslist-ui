import { useState, useRef, useCallback, useEffect } from "react";

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return isMobile;
}

const PLATFORMS = [
  { id:"ebay",      name:"eBay",      color:"#E53238", hasApi:true,  hasAuto:false },
  { id:"poshmark",  name:"Poshmark",  color:"#CC0033", hasApi:false, hasAuto:true  },
  { id:"vinted",    name:"Vinted",    color:"#007F5B", hasApi:false, hasAuto:true  },
  { id:"depop",     name:"Depop",     color:"#FF2300", hasApi:false, hasAuto:true  },
  { id:"mercari",   name:"Mercari",   color:"#E6332A", hasApi:false, hasAuto:true  },
  { id:"etsy",      name:"Etsy",      color:"#F1641E", hasApi:true,  hasAuto:false },
  { id:"grailed",   name:"Grailed",   color:"#A0A0A0", hasApi:false, hasAuto:true  },
  { id:"shopify",   name:"Shopify",   color:"#96BF48", hasApi:true,  hasAuto:false },
  { id:"esexymale", name:"eSexymale", color:"#8B1A4A", hasApi:false, hasAuto:true  },
];

const CONDITIONS   = ["New with tags","New without tags","Like new","Good","Fair","Poor"];
const SIZE_PRESETS = {
  apparel:["XS","S","M","L","XL","XXL","XXXL"],
  numeric:["28","30","32","34","36","38","40"],
  shoe:   ["6","7","8","9","10","11","12","13"],
  custom: [],
};
const COLORS = ["Black","White","Red","Pink","Blue","Navy","Green","Yellow","Orange","Purple","Brown","Grey","Beige","Multi"];

const API_ROOT   = "https://web-production-335c3.up.railway.app/api";
const PROXY_BASE = `${API_ROOT}/shopify`;

function generateHashtags(form) {
  return [form.brand,form.color,form.category,"forsale","vintage"]
    .filter(Boolean).map(p=>`#${p.toLowerCase().replace(/\s+/g,"")}`).join(" ");
}

function buildListing(platform, form) {
  const sizeStr   = form.sizes.join(" / ") || "One size";
  const photoNote = form.photos.length > 0 ? `${form.photos.length} photo(s) attached` : "No photos";
  const base = {
    title:form.title||"—", description:form.description||"—",
    price:form.price?`$${form.price}`:"—", sizes:sizeStr,
    color:form.color||"—", brand:form.brand||"—",
    condition:form.condition||"—", photos:photoNote,
  };
  const extras = {
    ebay:      { category:form.category||"—", shippingWeight:form.shippingWeight?`${form.shippingWeight} lbs`:"—" },
    poshmark:  { originalPrice:form.originalPrice?`$${form.originalPrice}`:"—" },
    vinted:    { shippingCountry:"US" },
    depop:     { hashtags:form.hashtags||generateHashtags(form) },
    mercari:   { shippingWeight:form.shippingWeight?`${form.shippingWeight} lbs`:"—", category:form.category||"—" },
    etsy:      { tags:form.tags||generateHashtags(form), materials:form.materials||"—" },
    grailed:   { category:form.category||"—", hashtags:form.hashtags||generateHashtags(form) },
    shopify:   { vendor:form.brand||"—", productType:form.category||"—", status:"active" },
    esexymale: { material:form.materials||"—", audience:"Men / Gay market" },
  };
  return { ...base, ...extras[platform.id] };
}

function useCredentials() {
  const [credStatus, setCredStatus] = useState({});
  const refresh = useCallback(async () => {
    try {
      const res  = await fetch(`${API_ROOT}/credentials/status`);
      const data = await res.json();
      setCredStatus(data.platforms || {});
    } catch {}
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const save = async (platform, email, password) => {
    const res = await fetch(`${API_ROOT}/credentials/${platform}`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Failed to save"); }
    await refresh();
  };
  const remove = async (platform) => {
    await fetch(`${API_ROOT}/credentials/${platform}`, { method:"DELETE" });
    await refresh();
  };
  return { credStatus, refresh, save, remove };
}function CredentialsPanel({ credStatus, onSave, onRemove }) {
  const [connecting, setConnecting] = useState(null);
  const [email, setEmail]           = useState("");
  const [password, setPassword]     = useState("");
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState("");
  const autoPlatforms = PLATFORMS.filter(p => p.hasAuto);
  const startConnect = (id) => { setConnecting(id); setEmail(""); setPassword(""); setError(""); };
  const submit = async () => {
    if (!email || !password) { setError("Enter both email and password."); return; }
    setSaving(true); setError("");
    try { await onSave(connecting, email, password); setConnecting(null); }
    catch(e) { setError(e.message); }
    setSaving(false);
  };
  return (
    <div>
      <p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:14, lineHeight:1.6 }}>
        Connect your accounts once — CrossList logs in and publishes for you automatically.
      </p>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {autoPlatforms.map(p => {
          const connected = !!credStatus[p.id];
          const isOpen    = connecting === p.id;
          return (
            <div key={p.id} style={{ background:"#141414", border:`1px solid ${connected?"#2a3a2a":isOpen?p.color+"55":"#2a2a2a"}`, borderRadius:10, overflow:"hidden" }}>
              <div style={{ padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:10, height:10, borderRadius:"50%", background:connected?"#4CAF50":p.color }} />
                  <span style={{ fontWeight:700, color:"#e8e8e8", fontSize:14 }}>{p.name}</span>
                  {connected && <span style={{ fontSize:10, color:"#4CAF50", fontWeight:700 }}>● CONNECTED</span>}
                </div>
                {connected ? (
                  <button onClick={() => onRemove(p.id)} style={{ padding:"6px 12px", background:"none", border:"1px solid #444", borderRadius:6, color:"#888", cursor:"pointer", fontSize:12 }}>Disconnect</button>
                ) : (
                  <button onClick={() => isOpen ? setConnecting(null) : startConnect(p.id)}
                    style={{ padding:"6px 14px", background:isOpen?"#222":p.color, color:isOpen?"#aaa":"#111", border:"none", borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:700, minHeight:36 }}>
                    {isOpen ? "Cancel" : "Connect"}
                  </button>
                )}
              </div>
              {isOpen && (
                <div style={{ padding:"0 16px 14px", display:"flex", flexDirection:"column", gap:8 }}>
                  <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email or username"
                    style={{ padding:"10px 12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:7, color:"#e8e8e8", fontSize:14, outline:"none" }} />
                  <input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="Password"
                    onKeyDown={e=>e.key==="Enter"&&submit()}
                    style={{ padding:"10px 12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:7, color:"#e8e8e8", fontSize:14, outline:"none" }} />
                  {error && <p style={{ color:"#e55", fontSize:11, margin:0 }}>{error}</p>}
                  <button onClick={submit} disabled={saving}
                    style={{ padding:"10px", background:saving?"#333":p.color, color:saving?"#666":"#111", border:"none", borderRadius:7, cursor:saving?"default":"pointer", fontWeight:700, fontSize:14, minHeight:44 }}>
                    {saving ? "Saving…" : `Save ${p.name} credentials`}
                  </button>
                  <p style={{ fontSize:10, color:"#444", margin:0, lineHeight:1.5 }}>🔒 Stored encrypted on your server. Never shared.</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop:16, padding:12, background:"#111", border:"1px solid #1e1e1e", borderRadius:8 }}>
        <p style={{ fontSize:11, color:"#555", margin:0, lineHeight:1.6 }}>
          <strong style={{ color:"#c8a96e" }}>⚠️ Risk reminder:</strong> These platforms have no official APIs. Automation may fail if they update their site and could flag your account. Use at your own discretion.
        </p>
      </div>
    </div>
  );
}

function PhotoUpload({ photos, setPhotos }) {
  const inputRef = useRef();
  const handleFiles = (e) => {
    Array.from(e.target.files).slice(0, 3-photos.length).forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => setPhotos(prev => [...prev, { url:ev.target.result, name:file.name }]);
      reader.readAsDataURL(file);
    });
  };
  const remove = i => setPhotos(prev => prev.filter((_,idx) => idx!==i));
  return (
    <div>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:8 }}>
        {photos.map((p,i) => (
          <div key={i} style={{ position:"relative", width:90, height:90 }}>
            <img src={p.url} alt="" style={{ width:90, height:90, objectFit:"cover", borderRadius:8, border:"2px solid #333" }} />
            <button onClick={() => remove(i)} style={{ position:"absolute", top:-6, right:-6, background:"#e53", color:"#fff", border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer", fontSize:14, fontWeight:"bold", lineHeight:"24px", padding:0 }}>×</button>
          </div>
        ))}
        {photos.length < 3 && (
          <div onClick={() => inputRef.current.click()} style={{ width:90, height:90, border:"2px dashed #555", borderRadius:8, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", cursor:"pointer", color:"#888", fontSize:11, gap:4 }}>
            <span style={{ fontSize:28, lineHeight:1 }}>+</span><span>Add photo</span>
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
  const toggle = s => setSizes(prev => prev.includes(s) ? prev.filter(x=>x!==s) : prev.length<4 ? [...prev,s] : prev);
  const addCustom = () => {
    const v = custom.trim();
    if (v && !sizes.includes(v) && sizes.length<4) { setSizes(p=>[...p,v]); setCustom(""); }
  };
  return (
    <div>
      <div style={{ display:"flex", gap:6, marginBottom:8, flexWrap:"wrap" }}>
        {["apparel","numeric","shoe","custom"].map(p => (
          <button key={p} onClick={()=>setPreset(p)} style={{ padding:"5px 12px", borderRadius:20, border:"1px solid #444", background:preset===p?"#c8a96e":"#1e1e1e", color:preset===p?"#111":"#aaa", cursor:"pointer", fontSize:13, fontWeight:preset===p?700:400, minHeight:36 }}>
            {p.charAt(0).toUpperCase()+p.slice(1)}
          </button>
        ))}
      </div>
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:8 }}>
        {opts.map(s => (
          <button key={s} onClick={()=>toggle(s)} style={{ padding:"6px 14px", borderRadius:6, border:`1px solid ${sizes.includes(s)?"#c8a96e":"#444"}`, background:sizes.includes(s)?"#c8a96e22":"#1e1e1e", color:sizes.includes(s)?"#c8a96e":"#888", cursor:"pointer", fontSize:14, minHeight:40 }}>{s}</button>
        ))}
      </div>
      {preset==="custom" && (
        <div style={{ display:"flex", gap:6 }}>
          <input value={custom} onChange={e=>setCustom(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addCustom()} placeholder="e.g. One Size, 2XL…" style={{ flex:1, padding:"10px 12px", background:"#1e1e1e", border:"1px solid #444", borderRadius:6, color:"#fff", fontSize:14 }} />
          <button onClick={addCustom} style={{ padding:"10px 16px", background:"#c8a96e", color:"#111", border:"none", borderRadius:6, cursor:"pointer", fontWeight:700, fontSize:14 }}>Add</button>
        </div>
      )}
      {sizes.length > 0 && (
        <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
          {sizes.map(s => (
            <span key={s} style={{ background:"#c8a96e22", border:"1px solid #c8a96e", color:"#c8a96e", borderRadius:6, padding:"4px 12px", fontSize:14 }}>
              {s} <span onClick={()=>setSizes(p=>p.filter(x=>x!==s))} style={{ cursor:"pointer", marginLeft:4 }}>×</span>
            </span>
          ))}
        </div>
      )}
      <p style={{ fontSize:11, color:"#666", margin:"6px 0 0" }}>Select up to 4 sizes.</p>
    </div>
  );
}function PlatformCard({ platform, form, rawForm, shopifyCreds, credStatus, onConnectClick, enabled, onToggle }) {
  const [copied, setCopied]             = useState(false);
  const [publishState, setPublishState] = useState("idle");
  const [publishMsg, setPublishMsg]     = useState("");
  const listing   = buildListing(platform, form);
  const text      = Object.entries(listing).map(([k,v]) => `${k.replace(/([A-Z])/g," $1").trim()}: ${v}`).join("\n");
  const copy      = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(()=>setCopied(false),1800); };
  const connected = credStatus?.[platform.id];
  const badge = platform.hasApi  ? { label:"API",  color:platform.color }
              : platform.hasAuto ? { label:"AUTO", color:"#c8a96e" }
              : null;
  const publishApi = async () => {
    setPublishState("publishing"); setPublishMsg("");
    try {
      const headers = { "Content-Type":"application/json" };
      if (platform.id==="shopify") {
        if (shopifyCreds?.store) headers["X-Shopify-Store"] = shopifyCreds.store;
        if (shopifyCreds?.token) headers["X-Shopify-Token"] = shopifyCreds.token;
      }
      const res  = await fetch(`${API_ROOT}/${platform.id}/publish`, { method:"POST", headers, body:JSON.stringify(rawForm) });
      const data = await res.json();
      if (!res.ok || data.success===false) throw new Error(data.error || `Failed (${res.status})`);
      setPublishState("done");
      setPublishMsg(data.url ? `Live → ${data.url}` : (data.note || "Published!"));
    } catch(e) { setPublishState("error"); setPublishMsg(e.message); }
  };
  const publishAuto = async () => {
    setPublishState("publishing"); setPublishMsg("Launching browser automation…");
    try {
      const res  = await fetch(`${API_ROOT}/autopost/${platform.id}`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(rawForm) });
      const data = await res.json();
      if (!res.ok || data.success===false) throw new Error(data.error || `Failed (${res.status})`);
      setPublishState("done");
      setPublishMsg(data.url ? `Live → ${data.url}` : "Published!");
    } catch(e) { setPublishState("error"); setPublishMsg(e.message); }
  };
  const needsOAuthConnect = publishState==="error" && /not connected|reconnect/i.test(publishMsg);
  const renderActionButton = () => {
    if (platform.hasApi) {
      if (needsOAuthConnect) return (
        <a href={`${API_ROOT}/${platform.id}/auth`} target="_blank" rel="noreferrer"
          style={{ flex:1, textAlign:"center", padding:"10px 0", background:platform.color, color:"#111", borderRadius:8, fontSize:13, fontWeight:700, textDecoration:"none", display:"flex", alignItems:"center", justifyContent:"center", minHeight:44 }}>
          Connect {platform.name} →
        </a>
      );
      return (
        <button onClick={publishApi} disabled={publishState==="publishing"}
          style={{ flex:1, padding:"10px 0", background:publishState==="done"?"#2a5a2a":publishState==="error"?"#5a2a2a":platform.color, color:publishState==="done"||publishState==="error"?"#fff":"#111", border:"none", borderRadius:8, cursor:publishState==="publishing"?"default":"pointer", fontSize:13, fontWeight:700, minHeight:44 }}>
          {publishState==="publishing"?"Publishing…":publishState==="done"?"✓ Published":publishState==="error"?"Retry":"Publish"}
        </button>
      );
    }
    if (platform.hasAuto) {
      if (!connected) return (
        <button onClick={() => onConnectClick(platform.id)}
          style={{ flex:1, padding:"10px 0", background:platform.color+"22", color:platform.color, border:`1px solid ${platform.color}55`, borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:700, minHeight:44 }}>
          Connect →
        </button>
      );
      return (
        <button onClick={publishAuto} disabled={publishState==="publishing"}
          style={{ flex:1, padding:"10px 0", background:publishState==="done"?"#2a5a2a":publishState==="error"?"#5a2a2a":"#c8a96e", color:publishState==="done"||publishState==="error"?"#fff":"#111", border:"none", borderRadius:8, cursor:publishState==="publishing"?"default":"pointer", fontSize:13, fontWeight:700, minHeight:44 }}>
          {publishState==="publishing"?"Auto-posting…":publishState==="done"?"✓ Posted!":publishState==="error"?"Retry":"Auto-post"}
        </button>
      );
    }
    return null;
  };
  return (
    <div style={{ background:"#141414", border:`1px solid ${enabled?platform.color:"#2a2a2a"}`, borderRadius:12, overflow:"hidden", transition:"border-color 0.2s" }}>
      <div style={{ background:enabled?`${platform.color}18`:"#1a1a1a", padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:10, height:10, borderRadius:"50%", background:platform.hasAuto&&connected?"#4CAF50":platform.color, flexShrink:0 }} />
          <span style={{ fontWeight:700, color:enabled?"#fff":"#555", fontSize:15 }}>{platform.name}</span>
          {badge && <span style={{ fontSize:9, fontWeight:700, color:badge.color, border:`1px solid ${badge.color}55`, borderRadius:4, padding:"1px 5px" }}>{badge.label}</span>}
          {platform.hasAuto && connected && <span style={{ fontSize:9, fontWeight:700, color:"#4CAF50" }}>●</span>}
        </div>
        <label style={{ display:"flex", alignItems:"center", cursor:"pointer", padding:"4px" }}>
          <div style={{ position:"relative", width:42, height:24 }}>
            <input type="checkbox" checked={enabled} onChange={onToggle} style={{ opacity:0, width:0, height:0, position:"absolute" }} />
            <div style={{ position:"absolute", inset:0, background:enabled?platform.color:"#333", borderRadius:20, transition:"background 0.2s" }} />
            <div style={{ position:"absolute", top:3, left:enabled?21:3, width:18, height:18, background:"#fff", borderRadius:"50%", transition:"left 0.2s" }} />
          </div>
        </label>
      </div>
      {enabled && (
        <div style={{ padding:"12px 16px" }}>
          <div style={{ background:"#0d0d0d", borderRadius:6, padding:10, fontSize:12, color:"#aaa", lineHeight:1.7, fontFamily:"monospace", maxHeight:150, overflowY:"auto", whiteSpace:"pre-wrap" }}>{text}</div>
          <div style={{ display:"flex", gap:8, marginTop:10 }}>
            <button onClick={copy} style={{ flex:"0 0 auto", padding:"10px 16px", background:copied?"#2a5a2a":"#222", color:copied?"#7dba7d":"#aaa", border:`1px solid ${copied?"#2a5a2a":"#333"}`, borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:600, minHeight:44 }}>
              {copied ? "✓" : "Copy"}
            </button>
            {renderActionButton()}
          </div>
          {publishMsg && <p style={{ fontSize:11, margin:"8px 0 0", color:publishState==="done"?"#7dba7d":publishState==="publishing"?"#c8a96e":"#d88", lineHeight:1.5, wordBreak:"break-all" }}>{publishMsg}</p>}
        </div>
      )}
    </div>
  );
}function ShopifyImport({ onImport, onCreds }) {
  const [open, setOpen]             = useState(false);
  const [storeUrl, setStoreUrl]     = useState("");
  const [token, setToken]           = useState("");
  const [storeInfo, setStoreInfo]   = useState(null);
  const [products, setProducts]     = useState([]);
  const [search, setSearch]         = useState("");
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [selected, setSelected]     = useState(null);
  const [totalCount, setTotalCount] = useState(null);
  const proxyHeaders = (extra={}) => ({
    "Content-Type":"application/json",
    "X-Shopify-Store":storeUrl.trim().replace(/^https?:\/\//,"").replace(/\/+$/,""),
    "X-Shopify-Token":token.trim(), ...extra,
  });
  const fetchProducts = async (titleFilter="") => {
    setLoading(true); setError(""); setProducts([]); setStoreInfo(null); setTotalCount(null);
    try {
      const storeRes = await fetch(`${PROXY_BASE}/store`, { headers:proxyHeaders() });
      if (!storeRes.ok) { const b = await storeRes.json().catch(()=>({})); throw new Error(b.error||`Proxy error ${storeRes.status}`); }
      const { store } = await storeRes.json();
      setStoreInfo(store);
      if (onCreds) onCreds({ store:storeUrl.trim().replace(/^https?:\/\//,"").replace(/\/+$/,""), token:token.trim() });
      const countRes = await fetch(`${PROXY_BASE}/products-count`, { headers:proxyHeaders() });
      if (countRes.ok) { const { count } = await countRes.json(); setTotalCount(count); }
      const params = new URLSearchParams({ limit:20 });
      if (titleFilter) params.set("title", titleFilter);
      const prodRes = await fetch(`${PROXY_BASE}/products?${params}`, { headers:proxyHeaders() });
      if (!prodRes.ok) { const b = await prodRes.json().catch(()=>({})); throw new Error(b.error||`Failed (${prodRes.status})`); }
      const { products:prods } = await prodRes.json();
      setProducts(prods||[]);
      if (!prods?.length) setError(titleFilter?`No products matching "${titleFilter}"`:"No active products found.");
    } catch(e) { setError(e.message); }
    setLoading(false);
  };
  const importProduct = (product) => {
    onImport({ title:product.title||"", description:product.description||"", price:product.price||"",
      originalPrice:product.originalPrice||"", brand:product.brand||"", category:product.category||"",
      tags:product.tags||"", hashtags:product.hashtags||"", materials:product.materials||"",
      color:product.color||"", condition:product.condition||"New with tags",
      shippingWeight:product.shippingWeight||"", department:"",
    }, product.sizes||[], (product.images||[]).slice(0,3));
    setOpen(false); setSelected(null);
  };
  if (!open) return (
    <button onClick={()=>setOpen(true)} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"12px 16px", background:"#0f1a0f", border:"1px solid #96BF4855", borderRadius:10, color:"#96BF48", cursor:"pointer", fontSize:14, fontWeight:600, minHeight:48, boxSizing:"border-box" }}>
      <span style={{ fontSize:18 }}>⬇</span> Import from Shopify Store
    </button>
  );
  return (
    <div style={{ background:"#0f1a0f", border:"1px solid #96BF4855", borderRadius:10, padding:16 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <span style={{ color:"#96BF48", fontWeight:700, fontSize:14 }}>⬇ Shopify Import</span>
        <button onClick={()=>setOpen(false)} style={{ background:"none", border:"none", color:"#666", cursor:"pointer", fontSize:20, padding:"4px 8px" }}>×</button>
      </div>
      {storeInfo && (
        <div style={{ background:"#1a2e1a", border:"1px solid #96BF4822", borderRadius:6, padding:"8px 12px", marginBottom:10, display:"flex", justifyContent:"space-between" }}>
          <span style={{ color:"#96BF48", fontSize:12, fontWeight:700 }}>✓ {storeInfo.name}</span>
          <span style={{ color:"#555", fontSize:11 }}>{totalCount!==null?`${totalCount} products`:""}</span>
        </div>
      )}
      <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:10 }}>
        <input value={storeUrl} onChange={e=>setStoreUrl(e.target.value)} placeholder="mystore.myshopify.com"
          style={{ padding:"12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:8, color:"#e8e8e8", fontSize:14, outline:"none" }} />
        <input value={token} onChange={e=>setToken(e.target.value)} type="password" placeholder="Admin API access token (shpat_...)"
          style={{ padding:"12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:8, color:"#e8e8e8", fontSize:14, outline:"none" }} />
        <button onClick={()=>fetchProducts()} disabled={loading||!storeUrl||!token}
          style={{ padding:"12px", background:loading?"#1a1a1a":"#96BF48", color:loading?"#555":"#111", border:"none", borderRadius:8, cursor:loading?"default":"pointer", fontWeight:700, fontSize:14, minHeight:48 }}>
          {loading?"Connecting…":storeInfo?"Refresh Products":"Connect & Fetch Products"}
        </button>
      </div>
      {products.length > 0 && (
        <div>
          <div style={{ display:"flex", gap:6, marginBottom:10 }}>
            <input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&fetchProducts(search)} placeholder="Search by title…"
              style={{ flex:1, padding:"10px 12px", background:"#111", border:"1px solid #2a3a2a", borderRadius:6, color:"#e8e8e8", fontSize:13, outline:"none" }} />
            <button onClick={()=>fetchProducts(search)} style={{ padding:"10px 14px", background:"#1a2e1a", border:"1px solid #96BF4844", borderRadius:6, color:"#96BF48", cursor:"pointer", fontSize:13, fontWeight:600, minHeight:44 }}>Go</button>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:6, maxHeight:200, overflowY:"auto" }}>
            {products.map(p => (
              <div key={p.shopifyProductId||p.title} onClick={()=>setSelected(p)}
                style={{ display:"flex", gap:10, alignItems:"center", padding:"10px 12px", background:selected?.shopifyProductId===p.shopifyProductId?"#1a2e1a":"#111", border:`1px solid ${selected?.shopifyProductId===p.shopifyProductId?"#96BF48":"#222"}`, borderRadius:8, cursor:"pointer", minHeight:56 }}>
                {p.images?.[0]?.url && <img src={p.images[0].url} alt="" style={{ width:44, height:44, objectFit:"cover", borderRadius:6, flexShrink:0 }} />}
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:14, color:"#e8e8e8", fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.title}</div>
                  <div style={{ fontSize:12, color:"#666" }}>{p.category&&`${p.category} · `}{p.price?`$${p.price}`:"—"}</div>
                </div>
                {selected?.shopifyProductId===p.shopifyProductId && <span style={{ marginLeft:"auto", color:"#96BF48", fontSize:16 }}>✓</span>}
              </div>
            ))}
          </div>
          {selected && (
            <button onClick={()=>importProduct(selected)} style={{ marginTop:10, width:"100%", padding:"12px 0", background:"#96BF48", color:"#111", border:"none", borderRadius:8, cursor:"pointer", fontWeight:700, fontSize:14, minHeight:48 }}>
              Import "{selected.title}" →
            </button>
          )}
        </div>
      )}
      {error && <p style={{ color:"#e55", fontSize:12, lineHeight:1.5, margin:"8px 0 0" }}>{error}</p>}
    </div>
  );
}

const FIELD = ({ label, children, hint }) => (
  <div style={{ marginBottom:20 }}>
    <label style={{ display:"block", fontSize:11, fontWeight:700, color:"#c8a96e", letterSpacing:1.2, textTransform:"uppercase", marginBottom:8 }}>{label}</label>
    {children}
    {hint && <p style={{ fontSize:11, color:"#555", margin:"4px 0 0" }}>{hint}</p>}
  </div>
);
const INPUT = (props) => (
  <input {...props} style={{ width:"100%", padding:"12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:8, color:"#e8e8e8", fontSize:15, boxSizing:"border-box", outline:"none", WebkitAppearance:"none", ...props.style }} />
);
const SELECT = ({ value, onChange, options }) => (
  <select value={value} onChange={onChange} style={{ width:"100%", padding:"12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:8, color:value?"#e8e8e8":"#666", fontSize:15, outline:"none", WebkitAppearance:"none", appearance:"none" }}>
    <option value="">Select…</option>
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
);
const TEXTAREA = (props) => (
  <textarea {...props} style={{ width:"100%", padding:"12px", background:"#1a1a1a", border:"1px solid #333", borderRadius:8, color:"#e8e8e8", fontSize:15, boxSizing:"border-box", outline:"none", resize:"vertical", minHeight:90, ...props.style }} />
);

function ListingForm({ form, set, photos, setPhotos, sizes, setSizes, onImport, onCreds }) {
  return (
    <div>
      <div style={{ marginBottom:20 }}><ShopifyImport onImport={onImport} onCreds={onCreds} /></div>
      <div style={{ borderTop:"1px solid #1e1e1e", paddingTop:20 }}>
        <FIELD label="Photos (up to 3)"><PhotoUpload photos={photos} setPhotos={setPhotos} /></FIELD>
        <FIELD label="Listing Title"><INPUT value={form.title} onChange={set("title")} placeholder="e.g. Vintage Levi's 501 Jeans — Black W32 L30" /></FIELD>
        <FIELD label="Description"><TEXTAREA value={form.description} onChange={set("description")} placeholder="Describe the item: fit, fabric, any flaws, measurements…" /></FIELD>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
          <FIELD label="Price ($)"><INPUT type="number" value={form.price} onChange={set("price")} placeholder="29.99" /></FIELD>
          <FIELD label="Original Price ($)" hint="Poshmark & Shopify"><INPUT type="number" value={form.originalPrice} onChange={set("originalPrice")} placeholder="89.99" /></FIELD>
        </div>
        <FIELD label="Brand / Maker"><INPUT value={form.brand} onChange={set("brand")} placeholder="e.g. Calvin Klein, Levi's…" /></FIELD>
        <FIELD label="Sizes (up to 4)"><SizeSelector sizes={sizes} setSizes={setSizes} /></FIELD>
        <FIELD label="Color"><SELECT value={form.color} onChange={set("color")} options={COLORS} /></FIELD>
        <FIELD label="Condition"><SELECT value={form.condition} onChange={set("condition")} options={CONDITIONS} /></FIELD>
        <FIELD label="Category / Product Type"><INPUT value={form.category} onChange={set("category")} placeholder="e.g. Men's Jeans, Swimwear…" /></FIELD>
        <FIELD label="Materials" hint="Etsy, Shopify & eSexymale"><INPUT value={form.materials} onChange={set("materials")} placeholder="e.g. 100% Cotton, Leather…" /></FIELD>
        <FIELD label="Shipping Weight (lbs)" hint="eBay, Mercari & Shopify"><INPUT type="number" value={form.shippingWeight} onChange={set("shippingWeight")} placeholder="0.5" /></FIELD>
        <FIELD label="Hashtags / Tags" hint="Depop, Grailed & Etsy — auto-generated if blank"><INPUT value={form.hashtags} onChange={set("hashtags")} placeholder="#vintage #menswear…" /></FIELD>
      </div>
    </div>
  );
}

function PlatformsPanel({ fullForm, rawForm, shopifyCreds, credStatus, onConnectClick, enabledPlatforms, togglePlatform }) {
  const connectedCount = PLATFORMS.filter(p => p.hasAuto && credStatus[p.id]).length;
  return (
    <div>
      {connectedCount < PLATFORMS.filter(p=>p.hasAuto).length && (
        <div style={{ background:"#1a1500", border:"1px solid #c8a96e33", borderRadius:10, padding:"12px 16px", marginBottom:14, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <p style={{ margin:0, fontSize:13, color:"#c8a96e", fontWeight:700 }}>Connect your accounts</p>
            <p style={{ margin:"2px 0 0", fontSize:11, color:"#666" }}>Go to the Accounts tab to enable auto-posting for Poshmark, Depop and more.</p>
          </div>
          <span style={{ fontSize:20 }}>🔑</span>
        </div>
      )}
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {PLATFORMS.map(p => (
          <PlatformCard key={p.id} platform={p} form={fullForm} rawForm={rawForm}
            shopifyCreds={shopifyCreds} credStatus={credStatus} onConnectClick={onConnectClick}
            enabled={!!enabledPlatforms[p.id]} onToggle={()=>togglePlatform(p.id)} />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState("form");
  const [photos, setPhotos] = useState([]);
  const [sizes,  setSizes]  = useState([]);
  const [enabledPlatforms, setEnabledPlatforms] = useState({ ebay:true, poshmark:true, depop:true, grailed:true, shopify:true });
  const [shopifyCreds, setShopifyCreds] = useState({ store:"", token:"" });
  const [form, setForm] = useState({
    title:"", description:"", price:"", originalPrice:"", brand:"",
    condition:"", color:"", category:"", department:"", shippingWeight:"",
    hashtags:"", tags:"", materials:"",
  });
  const { credStatus, save: saveCreds, remove: removeCreds } = useCredentials();
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const togglePlatform = id => setEnabledPlatforms(p => ({ ...p, [id]:!p[id] }));
  const handleShopifyImport = useCallback((f, s, ph) => {
    setForm(prev => ({ ...prev, ...f }));
    if (s.length)  setSizes(s);
    if (ph.length) setPhotos(ph);
  }, []);
  const handleConnectClick = () => { setTab("accounts"); };
  const fullForm    = { ...form, photos, sizes };
  const rawForm     = { ...form, sizes, images:photos.map(p=>({ url:p.url, name:p.name })) };
  const activeCount = Object.values(enabledPlatforms).filter(Boolean).length;
  const HEADER_H    = 60;
  const TAB_BAR_H   = isMobile ? 64 : 0;
  const TABS = [
    { id:"form",      label:"✏️ Listing",  hint:"Fill in details" },
    { id:"platforms", label:"🚀 Platforms", hint:`${activeCount} active` },
    { id:"accounts",  label:"🔑 Accounts",  hint:`${Object.values(credStatus).filter(Boolean).length} connected` },
  ];
  const sharedProps = { fullForm, rawForm, shopifyCreds, credStatus, onConnectClick:handleConnectClick, enabledPlatforms, togglePlatform };
  return (
    <div style={{ minHeight:"100vh", background:"#0a0a0a", color:"#e8e8e8", fontFamily:"'Inter','Helvetica Neue',sans-serif" }}>
      <div style={{ position:"sticky", top:0, zIndex:100, borderBottom:"1px solid #1e1e1e", padding:"0 20px", height:HEADER_H, display:"flex", alignItems:"center", justifyContent:"space-between", background:"#0a0a0a" }}>
        <div>
          <h1 style={{ margin:0, fontSize:isMobile?18:20, fontWeight:800, letterSpacing:-0.5, color:"#fff" }}>
            <span style={{ color:"#c8a96e" }}>✦</span> CrossList
          </h1>
          {!isMobile && <p style={{ margin:"1px 0 0", fontSize:11, color:"#555" }}>List once. Publish everywhere.</p>}
        </div>
        <div style={{ background:"#1a1a1a", border:"1px solid #2a2a2a", borderRadius:8, padding:"6px 12px", fontSize:12, color:"#c8a96e", fontWeight:700 }}>
          {activeCount} active
        </div>
      </div>
      {!isMobile && (
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 360px", maxWidth:1400, margin:"0 auto" }}>
          <div style={{ padding:24, borderRight:"1px solid #1a1a1a", overflowY:"auto", height:`calc(100vh - ${HEADER_H}px)` }}>
            <p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Fill in your listing once — or import from Shopify.</p>
            <ListingForm form={form} set={set} photos={photos} setPhotos={setPhotos} sizes={sizes} setSizes={setSizes} onImport={handleShopifyImport} onCreds={setShopifyCreds} />
          </div>
          <div style={{ padding:24, borderRight:"1px solid #1a1a1a", overflowY:"auto", height:`calc(100vh - ${HEADER_H}px)` }}>
            <p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Toggle platforms and publish.</p>
            <PlatformsPanel {...sharedProps} />
          </div>
          <div style={{ padding:24, overflowY:"auto", height:`calc(100vh - ${HEADER_H}px)` }}>
            <p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Connect your accounts for auto-posting.</p>
            <CredentialsPanel credStatus={credStatus} onSave={saveCreds} onRemove={removeCreds} />
          </div>
        </div>
      )}
      {isMobile && (
        <>
          <div style={{ padding:16, overflowY:"auto", height:`calc(100vh - ${HEADER_H}px - ${TAB_BAR_H}px)`, paddingBottom:24 }}>
            {tab==="form" && <><p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Fill in your listing details below.</p><ListingForm form={form} set={set} photos={photos} setPhotos={setPhotos} sizes={sizes} setSizes={setSizes} onImport={handleShopifyImport} onCreds={setShopifyCreds} /></>}
            {tab==="platforms" && <><p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Toggle platforms and publish.</p><PlatformsPanel {...sharedProps} /></>}
            {tab==="accounts" && <><p style={{ fontSize:12, color:"#666", marginTop:0, marginBottom:16 }}>Connect your accounts for auto-posting.</p><CredentialsPanel credStatus={credStatus} onSave={saveCreds} onRemove={removeCreds} /></>}
          </div>
          <div style={{ position:"fixed", bottom:0, left:0, right:0, height:TAB_BAR_H, background:"#111", borderTop:"1px solid #222", display:"flex", zIndex:100 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={()=>setTab(t.id)}
                style={{ flex:1, background:"none", border:"none", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:2, borderTop:`2px solid ${tab===t.id?"#c8a96e":"transparent"}`, transition:"border-color 0.15s" }}>
                <span style={{ fontSize:12, fontWeight:700, color:tab===t.id?"#c8a96e":"#666" }}>{t.label}</span>
                <span style={{ fontSize:10, color:tab===t.id?"#c8a96e88":"#444" }}>{t.hint}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
