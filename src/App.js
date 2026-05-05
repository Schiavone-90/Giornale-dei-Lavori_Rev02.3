import React, { useState, useRef } from "react";

const genId = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);

const QUALIFICHE = ["Operaio comune","Operaio specializzato","Caposquadra","Gruista","Carpentiere","Ferraiolo","Muratore","Elettricista","Idraulico","Topografo"];
const TIPI_MEZZO = ["Escavatore","Gru","Camion","Bobcat/Minipala","Autocarro","Dumper","Betoniera","Pompa calcestruzzo","Compressore","Rullo compattatore","Piattaforma aerea","Carrello elevatore","Trattore","Motopompa","Altro"];
const VISITATORI = ["DL","RUP","Collaudatore","Coordinatore Sicurezza (CSE)","Ispettorato del Lavoro","Tecnici Enti Erogatori","Altro"];
const ESITI = ["Positivo","Positivo con riserve","Negativo/Sospensione"];
const METEO_OPT = ["Sereno","Parzialmente nuvoloso","Nuvoloso","Pioggia leggera","Pioggia intensa","Temporale","Neve","Nebbia","Vento forte"];
const METEO_ICON = {"Sereno":"☀️","Parzialmente nuvoloso":"⛅","Nuvoloso":"☁️","Pioggia leggera":"🌦","Pioggia intensa":"🌧","Temporale":"⛈","Neve":"❄️","Nebbia":"🌫","Vento forte":"💨"};

/* ── persistence ── */
function load() { try { const s=localStorage.getItem("glp4"); return s?JSON.parse(s):null; } catch { return null; } }
function save(s) { try { localStorage.setItem("glp4",JSON.stringify(s)); } catch {} }

const initState = {
  dlPassword: "Dl01",
  ditte: [],           // { id, nome, piva, referente, password, cantieriIds:[] }
  cantieri: [],        // { id, oggetto, stazione, rup, dl, impresa, cig, cup, luogo }
  anagraficaOperai: [],// { id, nome, qualifica, dittaId, dittaNome }
  anagraficaMezzi: [], // { id, nome, tipo, modello, targa, dittaId, dittaNome }
  giornali: [],        // { id, cantiereId, ... }
};

/* ── tiny design tokens ── */
const T = {
  bg: "var(--color-background-tertiary)",
  surface: "var(--color-background-primary)",
  border: "var(--color-border-tertiary)",
  txt: "var(--color-text-primary)",
  txt2: "var(--color-text-secondary)",
  txt3: "var(--color-text-tertiary)",
  accent: "#2563EB",
  accentLight: "#EFF6FF",
  accentText: "#1D4ED8",
  warn: "#D97706",
  warnLight: "#FFFBEB",
  danger: "#DC2626",
  success: "#16A34A",
  successLight: "#F0FDF4",
};

const card = { background:T.surface, borderRadius:"var(--border-radius-lg)", border:`0.5px solid ${T.border}`, padding:"14px 16px" };
const cardBtn = { ...card, cursor:"pointer", marginBottom:8, transition:"border-color 0.1s" };
const inputFull = { width:"100%", boxSizing:"border-box" };

/* ── shared components ── */
const Divider = () => <div style={{ height:"0.5px", background:T.border, margin:"10px 0" }}/>;

function Btn({ children, onClick, variant="primary", small, full, style }) {
  const base = { borderRadius:"var(--border-radius-md)", cursor:"pointer", fontWeight:500, border:"none", transition:"opacity 0.1s", display:"inline-flex", alignItems:"center", justifyContent:"center", gap:6 };
  const variants = {
    primary: { background:T.accent, color:"#fff" },
    secondary: { background:T.surface, color:T.txt, border:`0.5px solid ${T.border}` },
    ghost: { background:"transparent", color:T.txt2, border:`0.5px solid ${T.border}` },
    danger: { background:"#FEF2F2", color:T.danger, border:`0.5px solid #FECACA` },
  };
  return (
    <button onClick={onClick} style={{ ...base, ...variants[variant], padding:small?"7px 14px":"10px 16px", fontSize:small?12:13, width:full?"100%":"auto", ...style }}>
      {children}
    </button>
  );
}

function Field({ label, children, row }) {
  return (
    <div style={{ marginBottom:10, display:row?"flex":undefined, alignItems:row?"center":undefined, gap:row?10:undefined }}>
      {label&&<label style={{ fontSize:12, color:T.txt2, display:row?"inline":undefined, marginBottom:row?0:4, whiteSpace:row?"nowrap":undefined }}>{label}</label>}
      {children}
    </div>
  );
}
function STitle({ children }) {
  return <p style={{ fontSize:11, fontWeight:500, color:T.txt3, textTransform:"uppercase", letterSpacing:"0.06em", margin:"0 0 10px" }}>{children}</p>;
}
function Card({ children, style }) { return <div style={{ ...card, marginBottom:12, ...style }}>{children}</div>; }
function Empty({ children }) { return <p style={{ fontSize:13, color:T.txt3, textAlign:"center", padding:"20px 0", margin:0 }}>{children}</p>; }
function KV({ label, value }) {
  if (!value && value!==0) return null;
  return <div style={{ display:"flex", gap:8, marginBottom:5, fontSize:13 }}><span style={{ color:T.txt2, minWidth:130, flexShrink:0 }}>{label}</span><span style={{ color:T.txt, fontWeight:500 }}>{value}</span></div>;
}
function Badge({ children, color="gray" }) {
  const map = { blue:[T.accentLight,T.accentText], green:[T.successLight,T.success], yellow:[T.warnLight,T.warn], red:["#FEF2F2",T.danger], gray:["var(--color-background-secondary)","var(--color-text-secondary)"] };
  const [bg,fg] = map[color]||map.gray;
  return <span style={{ fontSize:11, background:bg, color:fg, padding:"2px 8px", borderRadius:10, fontWeight:500 }}>{children}</span>;
}
function Tabs({ items, active, onChange }) {
  return (
    <div style={{ display:"flex", gap:6, padding:"8px 14px", overflowX:"auto", background:T.surface, borderBottom:`0.5px solid ${T.border}`, scrollbarWidth:"none" }}>
      {items.map(([k,l])=>(
        <button key={k} onClick={()=>onChange(k)} style={{ padding:"5px 12px", borderRadius:20, fontSize:12, fontWeight:active===k?500:400, border:`0.5px solid ${active===k?T.accent:T.border}`, background:active===k?T.accentLight:"transparent", color:active===k?T.accentText:T.txt2, cursor:"pointer", whiteSpace:"nowrap" }}>{l}</button>
      ))}
    </div>
  );
}
function TopBar({ title, onBack, onLogout, role, extra }) {
  return (
    <div style={{ background:T.surface, borderBottom:`0.5px solid ${T.border}`, display:"flex", alignItems:"center", gap:10, padding:"0 14px", height:50, position:"sticky", top:0, zIndex:20 }}>
      {onBack&&<button onClick={onBack} style={{ background:"none", border:"none", cursor:"pointer", color:T.txt2, fontSize:20, padding:"0 4px", lineHeight:1 }}>←</button>}
      <span style={{ fontSize:15, fontWeight:500, flex:1, color:T.txt, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{title}</span>
      {extra}
      {role==="dl"
        ? <Badge color="blue">DL</Badge>
        : <Badge color="gray">{role}</Badge>
      }
      {onLogout&&<button onClick={onLogout} style={{ background:"none", border:"none", cursor:"pointer", color:T.txt2, fontSize:12, padding:"0 4px" }}>Esci</button>}
    </div>
  );
}

/* ── ditta color avatar ── */
function DittaChip({ nome, size=32 }) {
  const initials = nome.split(" ").slice(0,2).map(w=>w[0]?.toUpperCase()||"").join("");
  const hues = [214,38,160,0,270,330];
  const h = hues[nome.charCodeAt(0)%hues.length];
  return (
    <div style={{ width:size, height:size, borderRadius:7, background:`hsl(${h},60%,92%)`, color:`hsl(${h},60%,35%)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.38, fontWeight:500, flexShrink:0 }}>
      {initials}
    </div>
  );
}

/* ════════════════════════════════════════════════
   ROOT
════════════════════════════════════════════════ */
export default function App() {
  const [db, setDb] = useState(()=>{ const d=load()||initState; if(!d.dlPassword) d.dlPassword="Dl01"; if(!d.ditte) d.ditte=[]; return d; });
  const [session, setSession] = useState(null); // { role:"dl" } | { role:"ditta", dittaId }
  const [view, setView] = useState("login");
  const [cantiereId, setCantiereId] = useState(null);
  const [giornaleId, setGiornaleId] = useState(null);

  const upDb = p => setDb(prev=>{ const n={...prev,...p}; save(n); return n; });
  const nav = v => setView(v);
  const cantiere = db.cantieri.find(c=>c.id===cantiereId);
  const giornale = db.giornali.find(g=>g.id===giornaleId);

  const isDL = session?.role==="dl";
  const roleLabel = isDL ? "DL" : (db.ditte.find(d=>d.id===session?.dittaId)?.nome||"Impresa");

  const visibleCantieri = isDL
    ? db.cantieri
    : db.cantieri.filter(c=>{
        const d = db.ditte.find(x=>x.id===session?.dittaId);
        return d?.cantieriIds?.includes(c.id);
      });

  const cantiereGiornali = db.giornali.filter(g=>g.cantiereId===cantiereId);

  const logout = () => { setSession(null); nav("login"); };

  /* VIEWS */
  if (view==="login") return <Login db={db} onLogin={(s)=>{ setSession(s); nav("cantieri"); }}/>;

  if (view==="cantieri") return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title="Cantieri" role={isDL?"dl":roleLabel} onLogout={logout}
        extra={isDL&&<Btn variant="ghost" small onClick={()=>nav("impostazioni")}>⚙ Impostazioni</Btn>}
      />
      <div style={{ padding:14 }}>
        {isDL&&<Btn full variant="primary" onClick={()=>nav("nuovo_cantiere")} style={{ marginBottom:12 }}>+ Nuovo cantiere</Btn>}
        {visibleCantieri.length===0&&<Empty>Nessun cantiere disponibile.</Empty>}
        {visibleCantieri.map(c=>(
          <div key={c.id} onClick={()=>{ setCantiereId(c.id); nav("dashboard"); }} style={cardBtn}>
            <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
              <div style={{ fontSize:24, lineHeight:1, marginTop:2 }}>🏗</div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:500, fontSize:14, color:T.txt }}>{c.oggetto||"Cantiere senza nome"}</div>
                <div style={{ fontSize:12, color:T.txt2, marginTop:2 }}>{c.stazione||"—"}{c.cig?` • ${c.cig}`:""}</div>
                <div style={{ display:"flex", gap:6, marginTop:6, flexWrap:"wrap" }}>
                  {c.luogo&&<Badge>📍 {c.luogo}</Badge>}
                  <Badge color="gray">{db.giornali.filter(g=>g.cantiereId===c.id).length} giornali</Badge>
                </div>
              </div>
              <span style={{ color:T.txt3, fontSize:18 }}>›</span>
            </div>
          </div>
        ))}
        {isDL&&<Btn variant="secondary" full onClick={()=>nav("anagrafica")} style={{ marginTop:8 }}>Anagrafica operai e mezzi</Btn>}
      </div>
    </div>
  );

  if (view==="impostazioni") return <Impostazioni db={db} upDb={upDb} onBack={()=>nav("cantieri")} roleLabel={isDL?"dl":roleLabel} onLogout={logout}/>;
  if (view==="anagrafica") return <Anagrafica db={db} upDb={upDb} onBack={()=>nav("cantieri")} roleLabel={isDL?"dl":roleLabel} onLogout={logout}/>;
  if (view==="nuovo_cantiere") return <FormCantiere db={db} onSave={c=>{ upDb({cantieri:[...db.cantieri,{...c,id:genId()}]}); nav("cantieri"); }} onCancel={()=>nav("cantieri")} roleLabel="dl" onLogout={logout}/>;
  if (view==="modifica_cantiere"&&cantiere) return <FormCantiere initial={cantiere} db={db} onSave={c=>{ upDb({cantieri:db.cantieri.map(x=>x.id===cantiere.id?{...x,...c}:x)}); nav("dashboard"); }} onCancel={()=>nav("dashboard")} roleLabel="dl" onLogout={logout}/>;

  if (view==="dashboard"&&cantiere) return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title={cantiere.oggetto||"Cantiere"} role={isDL?"dl":roleLabel} onBack={()=>nav("cantieri")} onLogout={logout}/>
      <div style={{ padding:14 }}>
        <Card>
          <STitle>Dati cantiere</STitle>
          <KV label="Stazione appaltante" value={cantiere.stazione}/>
          <KV label="RUP" value={cantiere.rup}/>
          <KV label="Direttore dei Lavori" value={cantiere.dl}/>
          <KV label="Impresa esecutrice" value={cantiere.impresa}/>
          {(cantiere.cig||cantiere.cup)&&<div style={{ display:"flex", gap:8, marginTop:4 }}>
            {cantiere.cig&&<Badge color="blue">CIG: {cantiere.cig}</Badge>}
            {cantiere.cup&&<Badge>CUP: {cantiere.cup}</Badge>}
          </div>}
        </Card>
        {isDL&&<Btn variant="ghost" small onClick={()=>nav("modifica_cantiere")} style={{ marginBottom:10 }}>Modifica cantiere</Btn>}
        <Btn full variant="secondary" onClick={()=>nav("lista_giornali")} style={{ marginBottom:8 }}>Giornali dei lavori ({cantiereGiornali.length})</Btn>
        {isDL&&<Btn full variant="primary" onClick={()=>nav("nuovo_giornale")}>+ Nuovo giornale</Btn>}
      </div>
    </div>
  );

  if (view==="lista_giornali") return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title="Giornali dei lavori" role={isDL?"dl":roleLabel} onBack={()=>nav("dashboard")} onLogout={logout}/>
      <div style={{ padding:14 }}>
        {cantiereGiornali.length===0&&<Empty>Nessun giornale ancora.</Empty>}
        {[...cantiereGiornali].reverse().map(g=>(
          <div key={g.id} onClick={()=>{ setGiornaleId(g.id); nav("view_giornale"); }} style={cardBtn}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ fontSize:24 }}>{METEO_ICON[g.meteo]||"📋"}</span>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                  <span style={{ fontWeight:500, fontSize:14 }}>N. {g.numero}</span>
                  <span style={{ fontSize:12, color:T.txt2 }}>{g.data}</span>
                  {g.sospeso&&<Badge color="yellow">Sospeso</Badge>}
                  {g.firmaDL&&g.firmaImpresa&&<Badge color="green">Firmato</Badge>}
                </div>
                <div style={{ fontSize:12, color:T.txt2, marginTop:2 }}>{g.operaiPresenti?.length||0} operai • {g.mezziUsati?.length||0} mezzi</div>
              </div>
              <span style={{ color:T.txt3, fontSize:18 }}>›</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (view==="nuovo_giornale") return <NuovoGiornale db={db} numero={cantiereGiornali.length+1} onSave={g=>{ upDb({giornali:[...db.giornali,{...g,id:genId(),cantiereId}]}); nav("lista_giornali"); }} onCancel={()=>nav("lista_giornali")} isDL={isDL} roleLabel={isDL?"dl":roleLabel} onLogout={logout}/>;
  if (view==="view_giornale"&&giornale) return <ViewGiornale g={giornale} cantiere={cantiere} isDL={isDL} db={db} roleLabel={isDL?"dl":roleLabel} onBack={()=>nav("lista_giornali")} onUpdate={p=>upDb({giornali:db.giornali.map(x=>x.id===giornale.id?{...x,...p}:x)})} onLogout={logout}/>;

  return null;
}

/* ════════════════════════════════════════════════
   LOGIN
════════════════════════════════════════════════ */
function Login({ db, onLogin }) {
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState("");

  const doLogin = () => {
    if (!pwd.trim()) return setErr("Inserisci la password.");
    if (pwd === db.dlPassword) { onLogin({role:"dl"}); return; }
    const ditta = db.ditte.find(d=>d.password===pwd);
    if (ditta) { onLogin({role:"ditta", dittaId:ditta.id}); return; }
    setErr("Password non riconosciuta.");
  };

  return (
    <div style={{ fontFamily:"var(--font-sans)", minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div style={{ ...card, width:"100%", maxWidth:340, padding:28 }}>
        <div style={{ textAlign:"center", marginBottom:24 }}>
          <div style={{ fontSize:36, marginBottom:10 }}>🏗</div>
          <div style={{ fontSize:17, fontWeight:500, color:T.txt }}>Giornale dei Lavori</div>
          <div style={{ fontSize:13, color:T.txt2, marginTop:4 }}>Inserisci la tua password per accedere</div>
        </div>
        <Field label="Password">
          <input type="password" value={pwd} onChange={e=>{ setPwd(e.target.value); setErr(""); }} onKeyDown={e=>e.key==="Enter"&&doLogin()} style={inputFull} placeholder="••••••••" />
        </Field>
        {err&&<div style={{ fontSize:12, color:T.danger, marginBottom:8 }}>{err}</div>}
        <Btn full onClick={doLogin}>Accedi</Btn>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════
   IMPOSTAZIONI (solo DL)
════════════════════════════════════════════════ */
function Impostazioni({ db, upDb, onBack, roleLabel, onLogout }) {
  const [tab, setTab] = useState("account");
  const [dlPwd, setDlPwd] = useState(db.dlPassword);
  const [dlPwdNew, setDlPwdNew] = useState(""); const [dlPwdConf, setDlPwdConf] = useState(""); const [dlMsg, setDlMsg] = useState(null);
  // nuova ditta
  const [nNome, setNNome] = useState(""); const [nPiva, setNPiva] = useState(""); const [nRef, setNRef] = useState(""); const [nPwd, setNPwd] = useState(""); const [nCantieri, setNCantieri] = useState([]);
  // edit ditta
  const [editId, setEditId] = useState(null); const [editData, setEditData] = useState({});

  const saveDlPwd = () => {
    if (!dlPwdNew.trim()) return setDlMsg({ok:false,msg:"Inserisci la nuova password."});
    if (dlPwdNew!==dlPwdConf) return setDlMsg({ok:false,msg:"Le password non corrispondono."});
    upDb({dlPassword:dlPwdNew}); setDlPwdNew(""); setDlPwdConf(""); setDlMsg({ok:true,msg:"Password aggiornata."});
  };

  const addDitta = () => {
    if (!nNome.trim()||!nPwd.trim()) return;
    upDb({ditte:[...db.ditte,{id:genId(),nome:nNome.trim(),piva:nPiva.trim(),referente:nRef.trim(),password:nPwd.trim(),cantieriIds:nCantieri}]});
    setNNome(""); setNPiva(""); setNRef(""); setNPwd(""); setNCantieri([]);
  };
  const startEdit = d => { setEditId(d.id); setEditData({nome:d.nome,piva:d.piva||"",referente:d.referente||"",password:d.password,cantieriIds:d.cantieriIds||[]}); };
  const saveEdit = () => { upDb({ditte:db.ditte.map(d=>d.id===editId?{...d,...editData}:d)}); setEditId(null); };
  const delDitta = id => upDb({ditte:db.ditte.filter(d=>d.id!==id)});

  const toggleCantiere = (id, list, setList) => setList(list.includes(id)?list.filter(x=>x!==id):[...list,id]);

  return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title="Impostazioni" role={roleLabel} onBack={onBack} onLogout={onLogout}/>
      <Tabs items={[["account","Il mio account"],["ditte","Ditte e accessi"]]} active={tab} onChange={setTab}/>
      <div style={{ padding:14 }}>

        {tab==="account"&&<>
          <Card>
            <STitle>Cambia password DL</STitle>
            <Field label="Nuova password"><input type="password" value={dlPwdNew} onChange={e=>setDlPwdNew(e.target.value)} style={inputFull} placeholder="Nuova password" /></Field>
            <Field label="Conferma password"><input type="password" value={dlPwdConf} onChange={e=>setDlPwdConf(e.target.value)} style={inputFull} placeholder="Ripeti la password" /></Field>
            {dlMsg&&<div style={{ fontSize:12, color:dlMsg.ok?T.success:T.danger, marginBottom:8 }}>{dlMsg.msg}</div>}
            <Btn onClick={saveDlPwd}>Salva password</Btn>
          </Card>
        </>}

        {tab==="ditte"&&<>
          {/* Form nuova ditta */}
          <Card>
            <STitle>Nuova ditta</STitle>
            <Field label="Nome / Ragione sociale"><input value={nNome} onChange={e=>setNNome(e.target.value)} style={inputFull} placeholder="Es. Rossi Costruzioni Srl" /></Field>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1 }}><Field label="P. IVA"><input value={nPiva} onChange={e=>setNPiva(e.target.value)} style={inputFull} placeholder="01234567890" /></Field></div>
              <div style={{ flex:1 }}><Field label="Referente"><input value={nRef} onChange={e=>setNRef(e.target.value)} style={inputFull} placeholder="Nome cognome" /></Field></div>
            </div>
            <Field label="Password di accesso"><input value={nPwd} onChange={e=>setNPwd(e.target.value)} style={inputFull} placeholder="Password per questa ditta" /></Field>
            {db.cantieri.length>0&&<>
              <p style={{ fontSize:12, color:T.txt2, margin:"4px 0 8px" }}>Cantieri visibili a questa ditta:</p>
              {db.cantieri.map(c=>(
                <label key={c.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6, cursor:"pointer", fontSize:13 }}>
                  <input type="checkbox" checked={nCantieri.includes(c.id)} onChange={()=>toggleCantiere(c.id,nCantieri,setNCantieri)}/>
                  {c.oggetto||"Cantiere senza nome"}
                </label>
              ))}
            </>}
            <Btn onClick={addDitta} style={{ marginTop:6 }}>Aggiungi ditta</Btn>
          </Card>

          {db.ditte.length===0&&<Empty>Nessuna ditta ancora.</Empty>}
          {db.ditte.map(d=>(
            <Card key={d.id}>
              {editId===d.id ? (
                <>
                  <STitle>Modifica ditta</STitle>
                  <Field label="Nome"><input value={editData.nome} onChange={e=>setEditData(p=>({...p,nome:e.target.value}))} style={inputFull}/></Field>
                  <div style={{ display:"flex", gap:8 }}>
                    <div style={{ flex:1 }}><Field label="P. IVA"><input value={editData.piva} onChange={e=>setEditData(p=>({...p,piva:e.target.value}))} style={inputFull}/></Field></div>
                    <div style={{ flex:1 }}><Field label="Referente"><input value={editData.referente} onChange={e=>setEditData(p=>({...p,referente:e.target.value}))} style={inputFull}/></Field></div>
                  </div>
                  <Field label="Password di accesso"><input value={editData.password} onChange={e=>setEditData(p=>({...p,password:e.target.value}))} style={inputFull}/></Field>
                  <p style={{ fontSize:12, color:T.txt2, margin:"4px 0 8px" }}>Cantieri visibili:</p>
                  {db.cantieri.map(c=>(
                    <label key={c.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6, cursor:"pointer", fontSize:13 }}>
                      <input type="checkbox" checked={(editData.cantieriIds||[]).includes(c.id)} onChange={()=>setEditData(p=>({ ...p, cantieriIds: p.cantieriIds?.includes(c.id)?p.cantieriIds.filter(x=>x!==c.id):[...(p.cantieriIds||[]),c.id] }))}/>
                      {c.oggetto||"Cantiere senza nome"}
                    </label>
                  ))}
                  <div style={{ display:"flex", gap:8, marginTop:8 }}>
                    <Btn onClick={saveEdit}>Salva</Btn>
                    <Btn variant="ghost" onClick={()=>setEditId(null)}>Annulla</Btn>
                  </div>
                </>
              ) : (
                <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
                  <DittaChip nome={d.nome}/>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:500, fontSize:14 }}>{d.nome}</div>
                    {d.piva&&<div style={{ fontSize:12, color:T.txt2 }}>P.IVA: {d.piva}</div>}
                    {d.referente&&<div style={{ fontSize:12, color:T.txt2 }}>Ref.: {d.referente}</div>}
                    <div style={{ fontSize:12, color:T.txt3, marginTop:2 }}>🔑 Password: <span style={{ fontFamily:"var(--font-mono)", color:T.txt }}>{d.password}</span></div>
                    <div style={{ display:"flex", gap:4, marginTop:6, flexWrap:"wrap" }}>
                      {(d.cantieriIds||[]).length===0
                        ? <Badge color="red">Nessun cantiere assegnato</Badge>
                        : (d.cantieriIds||[]).map(cid=>{ const c=db.cantieri.find(x=>x.id===cid); return c?<Badge key={cid} color="blue">{c.oggetto||"Cantiere"}</Badge>:null; })
                      }
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:6, flexShrink:0 }}>
                    <Btn variant="ghost" small onClick={()=>startEdit(d)}>Modifica</Btn>
                    <Btn variant="danger" small onClick={()=>delDitta(d.id)}>×</Btn>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </>}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════
   ANAGRAFICA
════════════════════════════════════════════════ */
function Anagrafica({ db, upDb, onBack, roleLabel, onLogout }) {
  const [tab, setTab] = useState("ditte");
  const [nNome, setNNome] = useState(""); const [nQual, setNQual] = useState(QUALIFICHE[0]); const [nOpDitta, setNOpDitta] = useState("");
  const [mNome, setMNome] = useState(""); const [mTipo, setMTipo] = useState(TIPI_MEZZO[0]); const [mModello, setMModello] = useState(""); const [mTarga, setMTarga] = useState(""); const [mDitta, setMDitta] = useState("");
  const [aDitta, setADitta] = useState(""); const [aPiva, setAPiva] = useState(""); const [aRef, setARef] = useState("");
  const ditte = db.ditte||[];

  const addAnagrDitta = () => {
    if (!aDitta.trim()) return;
    if (ditte.find(d=>d.nome===aDitta.trim())) return;
    upDb({ditte:[...ditte,{id:genId(),nome:aDitta.trim(),piva:aPiva.trim(),referente:aRef.trim(),password:"",cantieriIds:[]}]});
    setADitta(""); setAPiva(""); setARef("");
  };
  const addOp = () => {
    if (!nNome.trim()) return;
    const d = ditte.find(x=>x.nome===nOpDitta);
    upDb({anagraficaOperai:[...db.anagraficaOperai,{id:genId(),nome:nNome.trim(),qualifica:nQual,dittaId:d?.id||null,dittaNome:d?.nome||""}]});
    setNNome("");
  };
  const addM = () => {
    if (!mNome.trim()) return;
    const d = ditte.find(x=>x.nome===mDitta);
    upDb({anagraficaMezzi:[...db.anagraficaMezzi,{id:genId(),nome:mNome.trim(),tipo:mTipo,modello:mModello.trim(),targa:mTarga.trim().toUpperCase(),dittaId:d?.id||null,dittaNome:d?.nome||""}]});
    setMNome(""); setMModello(""); setMTarga("");
  };

  const opGruppi = groupByDitta(db.anagraficaOperai, ditte);
  const mGruppi = groupByDitta(db.anagraficaMezzi, ditte);

  return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title="Anagrafica" role={roleLabel} onBack={onBack} onLogout={onLogout}/>
      <Tabs items={[["ditte","Ditte"],["operai","Operai"],["mezzi","Mezzi"]]} active={tab} onChange={setTab}/>
      <div style={{ padding:14 }}>

        {tab==="ditte"&&<>
          <Card>
            <STitle>Aggiungi ditta all'anagrafica</STitle>
            <p style={{ fontSize:12, color:T.txt3, margin:"0 0 8px" }}>Puoi anche creare ditte con credenziali di accesso nella sezione Impostazioni.</p>
            <Field label="Nome / Ragione sociale"><input value={aDitta} onChange={e=>setADitta(e.target.value)} style={inputFull} placeholder="Es. Bianchi Impianti Srl"/></Field>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1 }}><Field label="P. IVA"><input value={aPiva} onChange={e=>setAPiva(e.target.value)} style={inputFull}/></Field></div>
              <div style={{ flex:1 }}><Field label="Referente"><input value={aRef} onChange={e=>setARef(e.target.value)} style={inputFull}/></Field></div>
            </div>
            <Btn onClick={addAnagrDitta}>Aggiungi ditta</Btn>
          </Card>
          {ditte.length===0&&<Empty>Nessuna ditta ancora.</Empty>}
          {ditte.map(d=>(
            <Card key={d.id}>
              <div style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
                <DittaChip nome={d.nome}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:500, fontSize:14 }}>{d.nome}</div>
                  {d.piva&&<div style={{ fontSize:12, color:T.txt2 }}>P.IVA: {d.piva}</div>}
                  {d.referente&&<div style={{ fontSize:12, color:T.txt2 }}>Ref.: {d.referente}</div>}
                  <div style={{ display:"flex", gap:6, marginTop:6 }}>
                    <Badge color="blue">👷 {db.anagraficaOperai.filter(o=>o.dittaId===d.id).length}</Badge>
                    <Badge>🚜 {db.anagraficaMezzi.filter(m=>m.dittaId===d.id).length}</Badge>
                    {d.password&&<Badge color="green">Accesso attivo</Badge>}
                  </div>
                </div>
                <Btn variant="danger" small onClick={()=>upDb({ditte:ditte.filter(x=>x.id!==d.id),anagraficaOperai:db.anagraficaOperai.map(o=>o.dittaId===d.id?{...o,dittaId:null,dittaNome:""}:o),anagraficaMezzi:db.anagraficaMezzi.map(m=>m.dittaId===d.id?{...m,dittaId:null,dittaNome:""}:m)})}>×</Btn>
              </div>
            </Card>
          ))}
        </>}

        {tab==="operai"&&<>
          <Card>
            <STitle>Aggiungi operaio</STitle>
            <Field label="Nome e cognome"><input value={nNome} onChange={e=>setNNome(e.target.value)} style={inputFull} placeholder="Es. Mario Rossi"/></Field>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1 }}><Field label="Qualifica"><select value={nQual} onChange={e=>setNQual(e.target.value)} style={inputFull}>{QUALIFICHE.map(q=><option key={q}>{q}</option>)}</select></Field></div>
              <div style={{ flex:1 }}><Field label="Ditta"><select value={nOpDitta} onChange={e=>setNOpDitta(e.target.value)} style={inputFull}><option value="">— Nessuna —</option>{ditte.map(d=><option key={d.id}>{d.nome}</option>)}</select></Field></div>
            </div>
            <Btn onClick={addOp}>Aggiungi operaio</Btn>
          </Card>
          {db.anagraficaOperai.length===0&&<Empty>Nessun operaio ancora.</Empty>}
          {opGruppi.map(g=><GruppoList key={g.id} g={g} type="op" onDel={id=>upDb({anagraficaOperai:db.anagraficaOperai.filter(x=>x.id!==id)})}/>)}
        </>}

        {tab==="mezzi"&&<>
          <Card>
            <STitle>Aggiungi mezzo</STitle>
            <Field label="Nome / Descrizione"><input value={mNome} onChange={e=>setMNome(e.target.value)} style={inputFull} placeholder="Es. Escavatore principale"/></Field>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1 }}><Field label="Tipo"><select value={mTipo} onChange={e=>setMTipo(e.target.value)} style={inputFull}>{TIPI_MEZZO.map(t=><option key={t}>{t}</option>)}</select></Field></div>
              <div style={{ flex:1 }}><Field label="Targa"><input value={mTarga} onChange={e=>setMTarga(e.target.value)} style={inputFull} placeholder="AB123CD"/></Field></div>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1 }}><Field label="Modello"><input value={mModello} onChange={e=>setMModello(e.target.value)} style={inputFull} placeholder="CAT 320"/></Field></div>
              <div style={{ flex:1 }}><Field label="Ditta"><select value={mDitta} onChange={e=>setMDitta(e.target.value)} style={inputFull}><option value="">— Nessuna —</option>{ditte.map(d=><option key={d.id}>{d.nome}</option>)}</select></Field></div>
            </div>
            <Btn onClick={addM}>Aggiungi mezzo</Btn>
          </Card>
          {db.anagraficaMezzi.length===0&&<Empty>Nessun mezzo ancora.</Empty>}
          {mGruppi.map(g=><GruppoList key={g.id} g={g} type="mezzo" onDel={id=>upDb({anagraficaMezzi:db.anagraficaMezzi.filter(x=>x.id!==id)})}/>)}
        </>}
      </div>
    </div>
  );
}

function groupByDitta(items, ditte) {
  return [
    ...ditte.map(d=>({label:d.nome,id:d.id,items:items.filter(o=>o.dittaId===d.id)})).filter(g=>g.items.length>0),
    {label:"Senza ditta",id:"__none__",items:items.filter(o=>!o.dittaId||!ditte.find(d=>d.id===o.dittaId))}
  ].filter(g=>g.items.length>0);
}

function GruppoList({ g, type, onDel }) {
  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
        {g.id!=="__none__"&&<DittaChip nome={g.label} size={26}/>}
        <span style={{ fontWeight:500, fontSize:13, color:T.txt }}>{g.label}</span>
        <Badge color="blue">{g.items.length}</Badge>
      </div>
      <Card style={{ padding:"4px 14px" }}>
        {g.items.map((item,i)=>(
          <div key={item.id} style={{ display:"flex", alignItems:"center", borderBottom:i<g.items.length-1?`0.5px solid ${T.border}`:"none", padding:"9px 0" }}>
            <span style={{ fontSize:16, marginRight:10 }}>{type==="op"?"👷":"🚜"}</span>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:500, fontSize:13 }}>{item.nome}</div>
              <div style={{ fontSize:11, color:T.txt2 }}>{type==="op"?item.qualifica:`${item.tipo}${item.targa?` • ${item.targa}`:""}`}</div>
            </div>
            <button onClick={()=>onDel(item.id)} style={{ background:"none", border:"none", cursor:"pointer", color:T.danger, fontSize:18, lineHeight:1 }}>×</button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ════════════════════════════════════════════════
   FORM CANTIERE
════════════════════════════════════════════════ */
function FormCantiere({ initial={}, db, onSave, onCancel, roleLabel, onLogout }) {
  const [f, setF] = useState({ oggetto:"",stazione:"",rup:"",dl:"",impresa:"",cig:"",cup:"",luogo:"", ...initial });
  const s = (k,v) => setF(p=>({...p,[k]:v}));
  return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title={initial.id?"Modifica cantiere":"Nuovo cantiere"} role={roleLabel} onBack={onCancel} onLogout={onLogout}/>
      <div style={{ padding:14 }}>
        <Card>
          <STitle>Informazioni generali</STitle>
          <Field label="Oggetto del progetto"><input value={f.oggetto} onChange={e=>s("oggetto",e.target.value)} style={inputFull}/></Field>
          <Field label="Luogo dei lavori"><input value={f.luogo} onChange={e=>s("luogo",e.target.value)} style={inputFull}/></Field>
        </Card>
        <Card>
          <STitle>Soggetti</STitle>
          {[["stazione","Stazione appaltante"],["rup","RUP"],["dl","Direttore dei Lavori"],["impresa","Impresa esecutrice"]].map(([k,l])=>(
            <Field key={k} label={l}><input value={f[k]} onChange={e=>s(k,e.target.value)} style={inputFull}/></Field>
          ))}
        </Card>
        <Card>
          <STitle>Codici</STitle>
          <div style={{ display:"flex", gap:8 }}>
            <div style={{ flex:1 }}><Field label="CIG"><input value={f.cig} onChange={e=>s("cig",e.target.value)} style={inputFull}/></Field></div>
            <div style={{ flex:1 }}><Field label="CUP"><input value={f.cup} onChange={e=>s("cup",e.target.value)} style={inputFull}/></Field></div>
          </div>
        </Card>
        <div style={{ display:"flex", gap:8 }}>
          <Btn variant="secondary" onClick={onCancel} style={{ flex:1 }}>Annulla</Btn>
          <Btn onClick={()=>onSave(f)} style={{ flex:2 }}>Salva cantiere</Btn>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════
   NUOVO GIORNALE
════════════════════════════════════════════════ */
function NuovoGiornale({ db, numero, onSave, onCancel, isDL, roleLabel, onLogout }) {
  const [tab, setTab] = useState("generale");
  const [data, setData] = useState(today());
  const [meteo, setMeteo] = useState("Sereno");
  const [tempMin, setTempMin] = useState(""); const [tempMax, setTempMax] = useState("");
  const [lavorazioni, setLavorazioni] = useState("");
  const [sospeso, setSospeso] = useState(false); const [causaSosp, setCausaSosp] = useState("Causa meteorologica"); const [altroMotivo, setAltroMotivo] = useState("");
  const [ripresa, setRipresa] = useState(false); const [dataRipresa, setDataRipresa] = useState(""); const [motivoRipresa, setMotivoRipresa] = useState(""); const [noteRipresa, setNoteRipresa] = useState("");
  const [operaiPresenti, setOperaiPresenti] = useState([]);
  const [mezziUsati, setMezziUsati] = useState([]);
  const [sopralluoghi, setSopralluoghi] = useState([]);
  const [photos, setPhotos] = useState([]);
  const fileRef = useRef();
  const ditte = db.ditte||[];

  const opGruppi = groupByDitta(db.anagraficaOperai, ditte);
  const mGruppi = groupByDitta(db.anagraficaMezzi, ditte);
  const toggleOp = o => setOperaiPresenti(p=>p.find(x=>x.id===o.id)?p.filter(x=>x.id!==o.id):[...p,{...o,ore:8}]);
  const toggleM = m => setMezziUsati(p=>p.find(x=>x.id===m.id)?p.filter(x=>x.id!==m.id):[...p,m]);
  const addSopr = () => setSopralluoghi(p=>[...p,{id:genId(),soggetto:"DL",ente:"",oraIngresso:"",oraUscita:"",finalita:"",prescrizioni:"",esito:"Positivo",note:""}]);
  const updS = (id,k,v) => setSopralluoghi(p=>p.map(s=>s.id===id?{...s,[k]:v}:s));
  const handlePhoto = e => Array.from(e.target.files).forEach(f=>{const r=new FileReader();r.onload=ev=>setPhotos(p=>[...p,{id:genId(),name:f.name,data:ev.target.result}]);r.readAsDataURL(f);});
  const save = () => onSave({numero,data,meteo,tempMin,tempMax,lavorazioni,sospeso,causaSosp,altroMotivo,ripresa,dataRipresa,motivoRipresa,noteRipresa,operaiPresenti,mezziUsati,sopralluoghi,photos,riserve:[],firmaDL:false,firmaImpresa:false});

  const TABS = [["generale","Generale"],["operai","Operai"],["mezzi","Mezzi"],["sopralluoghi","Sopralluoghi"],["sospensione","Sosp./Ripresa"],["foto","Foto"]];

  return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title={`Giornale n. ${numero}`} role={isDL?"dl":roleLabel} onBack={onCancel} onLogout={onLogout}/>
      <Tabs items={TABS} active={tab} onChange={setTab}/>
      <div style={{ padding:14 }}>

        {tab==="generale"&&<>
          <Card>
            <Field label="Data"><input type="date" value={data} onChange={e=>setData(e.target.value)} style={inputFull}/></Field>
            <Field label="Meteo"><select value={meteo} onChange={e=>setMeteo(e.target.value)} style={inputFull}>{METEO_OPT.map(m=><option key={m}>{METEO_ICON[m]} {m}</option>)}</select></Field>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1 }}><Field label="Temp. min °C"><input type="number" value={tempMin} onChange={e=>setTempMin(e.target.value)} style={inputFull}/></Field></div>
              <div style={{ flex:1 }}><Field label="Temp. max °C"><input type="number" value={tempMax} onChange={e=>setTempMax(e.target.value)} style={inputFull}/></Field></div>
            </div>
          </Card>
          <Card>
            <STitle>Lavorazioni eseguite</STitle>
            <textarea value={lavorazioni} onChange={e=>setLavorazioni(e.target.value)} rows={5} style={{ ...inputFull, resize:"vertical" }} placeholder="Descrivi le lavorazioni..."/>
          </Card>
        </>}

        {tab==="operai"&&<>
          <div style={{ background:"#EFF6FF", borderRadius:"var(--border-radius-md)", padding:"9px 12px", marginBottom:12, fontSize:13, color:T.accentText }}>
            {operaiPresenti.length} / {db.anagraficaOperai.length} operai selezionati
          </div>
          {db.anagraficaOperai.length===0&&<Empty>Aggiungi operai in anagrafica prima.</Empty>}
          {opGruppi.map(g=>(
            <div key={g.id} style={{ marginBottom:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                {g.id!=="__none__"&&<DittaChip nome={g.label} size={24}/>}
                <span style={{ fontWeight:500, fontSize:13 }}>{g.label}</span>
                <Badge color="blue">{g.items.filter(o=>operaiPresenti.find(x=>x.id===o.id)).length}/{g.items.length}</Badge>
              </div>
              {g.items.map(o=>{const p=operaiPresenti.find(x=>x.id===o.id);return(
                <div key={o.id} style={{ ...card, marginBottom:6, border:`0.5px solid ${p?T.accent:T.border}` }}>
                  <div style={{ display:"flex", alignItems:"center" }}>
                    <input type="checkbox" checked={!!p} onChange={()=>toggleOp(o)} style={{ marginRight:10 }}/>
                    <span style={{ flex:1, fontWeight:500, fontSize:13 }}>{o.nome}</span>
                    <span style={{ fontSize:12, color:T.txt2 }}>{o.qualifica}</span>
                  </div>
                  {p&&<div style={{ display:"flex", alignItems:"center", gap:8, marginTop:8, borderTop:`0.5px solid ${T.border}`, paddingTop:8 }}>
                    <span style={{ fontSize:12, color:T.txt2 }}>Ore lavorate:</span>
                    <input type="number" value={p.ore} min={0} max={24} onChange={e=>setOperaiPresenti(ps=>ps.map(x=>x.id===o.id?{...x,ore:e.target.value}:x))} style={{ width:60 }}/>
                  </div>}
                </div>
              );})}
            </div>
          ))}
        </>}

        {tab==="mezzi"&&<>
          <div style={{ background:"#F0FDF4", borderRadius:"var(--border-radius-md)", padding:"9px 12px", marginBottom:12, fontSize:13, color:T.success }}>
            {mezziUsati.length} / {db.anagraficaMezzi.length} mezzi selezionati
          </div>
          {db.anagraficaMezzi.length===0&&<Empty>Aggiungi mezzi in anagrafica prima.</Empty>}
          {mGruppi.map(g=>(
            <div key={g.id} style={{ marginBottom:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                {g.id!=="__none__"&&<DittaChip nome={g.label} size={24}/>}
                <span style={{ fontWeight:500, fontSize:13 }}>{g.label}</span>
                <Badge color="green">{g.items.filter(m=>mezziUsati.find(x=>x.id===m.id)).length}/{g.items.length}</Badge>
              </div>
              {g.items.map(m=>{const u=mezziUsati.find(x=>x.id===m.id);return(
                <div key={m.id} onClick={()=>toggleM(m)} style={{ ...card, marginBottom:6, border:`0.5px solid ${u?T.accent:T.border}`, cursor:"pointer", display:"flex", alignItems:"center", gap:10 }}>
                  <input type="checkbox" checked={!!u} readOnly/>
                  <div>
                    <div style={{ fontWeight:500, fontSize:13 }}>{m.nome}</div>
                    <div style={{ fontSize:11, color:T.txt2 }}>{m.tipo}{m.targa?` • ${m.targa}`:""}</div>
                  </div>
                </div>
              );})}
            </div>
          ))}
        </>}

        {tab==="sopralluoghi"&&<>
          <Btn variant="secondary" full onClick={addSopr} style={{ marginBottom:12 }}>+ Aggiungi sopralluogo</Btn>
          {sopralluoghi.map(s=>(
            <Card key={s.id}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
                <STitle>Sopralluogo</STitle>
                <button onClick={()=>setSopralluoghi(p=>p.filter(x=>x.id!==s.id))} style={{ background:"none", border:"none", cursor:"pointer", color:T.danger, fontSize:18 }}>×</button>
              </div>
              <Field label="Soggetto"><select value={s.soggetto} onChange={e=>updS(s.id,"soggetto",e.target.value)} style={inputFull}>{VISITATORI.map(v=><option key={v}>{v}</option>)}</select></Field>
              <Field label="Ente"><input value={s.ente} onChange={e=>updS(s.id,"ente",e.target.value)} style={inputFull}/></Field>
              <div style={{ display:"flex", gap:8 }}>
                <div style={{ flex:1 }}><Field label="Ora ingresso"><input type="time" value={s.oraIngresso} onChange={e=>updS(s.id,"oraIngresso",e.target.value)} style={inputFull}/></Field></div>
                <div style={{ flex:1 }}><Field label="Ora uscita"><input type="time" value={s.oraUscita} onChange={e=>updS(s.id,"oraUscita",e.target.value)} style={inputFull}/></Field></div>
              </div>
              <Field label="Finalità"><input value={s.finalita} onChange={e=>updS(s.id,"finalita",e.target.value)} style={inputFull}/></Field>
              <Field label="Prescrizioni"><textarea value={s.prescrizioni} onChange={e=>updS(s.id,"prescrizioni",e.target.value)} rows={2} style={{ ...inputFull, resize:"vertical" }}/></Field>
              <Field label="Esito"><select value={s.esito} onChange={e=>updS(s.id,"esito",e.target.value)} style={inputFull}>{ESITI.map(e=><option key={e}>{e}</option>)}</select></Field>
            </Card>
          ))}
        </>}

        {tab==="sospensione"&&<>
          <Card>
            <STitle>Sospensione</STitle>
            <label style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontSize:13, padding:"6px 0" }}>
              <input type="checkbox" checked={sospeso} onChange={e=>setSospeso(e.target.checked)}/>
              Lavori sospesi in questa giornata
            </label>
            {sospeso&&<div style={{ marginTop:10, borderTop:`0.5px solid ${T.border}`, paddingTop:10 }}>
              <Field label="Causa"><select value={causaSosp} onChange={e=>setCausaSosp(e.target.value)} style={inputFull}><option>Causa meteorologica</option><option>Altro</option></select></Field>
              {causaSosp==="Altro"&&<Field label="Specifica"><textarea value={altroMotivo} onChange={e=>setAltroMotivo(e.target.value)} rows={2} style={{ ...inputFull, resize:"vertical" }}/></Field>}
            </div>}
          </Card>
          <Card>
            <STitle>Ripresa</STitle>
            <label style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontSize:13, padding:"6px 0" }}>
              <input type="checkbox" checked={ripresa} onChange={e=>setRipresa(e.target.checked)}/>
              Lavori ripresi in questa giornata
            </label>
            {ripresa&&<div style={{ marginTop:10, borderTop:`0.5px solid ${T.border}`, paddingTop:10 }}>
              <Field label="Data ripresa"><input type="date" value={dataRipresa} onChange={e=>setDataRipresa(e.target.value)} style={inputFull}/></Field>
              <Field label="Motivazione"><input value={motivoRipresa} onChange={e=>setMotivoRipresa(e.target.value)} style={inputFull}/></Field>
              <Field label="Note"><textarea value={noteRipresa} onChange={e=>setNoteRipresa(e.target.value)} rows={2} style={{ ...inputFull, resize:"vertical" }}/></Field>
            </div>}
          </Card>
        </>}

        {tab==="foto"&&<>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handlePhoto} style={{ display:"none" }}/>
          <Btn variant="secondary" full onClick={()=>fileRef.current.click()} style={{ marginBottom:12 }}>+ Aggiungi foto</Btn>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            {photos.map(p=>(
              <div key={p.id} style={{ position:"relative" }}>
                <img src={p.data} alt={p.name} style={{ width:"100%", borderRadius:"var(--border-radius-md)", display:"block" }}/>
                <button onClick={()=>setPhotos(ps=>ps.filter(x=>x.id!==p.id))} style={{ position:"absolute", top:4, right:4, background:"rgba(0,0,0,0.5)", color:"#fff", border:"none", borderRadius:"50%", width:22, height:22, cursor:"pointer", fontSize:14, lineHeight:"22px", textAlign:"center", padding:0 }}>×</button>
              </div>
            ))}
          </div>
        </>}

        <div style={{ display:"flex", gap:8, marginTop:20 }}>
          <Btn variant="secondary" onClick={onCancel} style={{ flex:1 }}>Annulla</Btn>
          <Btn onClick={save} style={{ flex:2 }}>Salva giornale</Btn>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════
   VIEW GIORNALE
════════════════════════════════════════════════ */
function ViewGiornale({ g, cantiere, isDL, db, roleLabel, onBack, onUpdate, onLogout }) {
  const [tab, setTab] = useState("riepilogo");
  const [riserva, setRiserva] = useState("");
  const ditte = db?.ditte||[];
  const TABS = [["riepilogo","Riepilogo"],["operai","Operai"],["mezzi","Mezzi"],["sopralluoghi","Sopralluoghi"],["sosp","Sosp./Ripresa"],["riserve","Riserve"],["firme","Firme"]];

  const opGruppi = groupByDitta(g.operaiPresenti||[], ditte);
  const mGruppi = groupByDitta(g.mezziUsati||[], ditte);
  const exportPDF = () => { const w=window.open("","_blank"); w.document.write(buildPDF(g,cantiere,ditte)); w.document.close(); w.focus(); setTimeout(()=>w.print(),600); };

  return (
    <div style={{ fontFamily:"var(--font-sans)", background:T.bg, minHeight:"100vh" }}>
      <TopBar title={`N. ${g.numero} — ${g.data}`} role={isDL?"dl":roleLabel} onBack={onBack} onLogout={onLogout}
        extra={isDL&&<button onClick={exportPDF} style={{ background:"none", border:"none", cursor:"pointer", color:T.txt2, fontSize:16, padding:"0 4px" }} title="Esporta PDF">⬇</button>}
      />
      <Tabs items={TABS} active={tab} onChange={setTab}/>
      <div style={{ padding:14 }}>

        {tab==="riepilogo"&&<>
          <div style={{ background:T.surface, borderRadius:"var(--border-radius-lg)", border:`0.5px solid ${T.border}`, padding:"14px 16px", marginBottom:12, display:"flex", gap:14, alignItems:"center" }}>
            <span style={{ fontSize:36 }}>{METEO_ICON[g.meteo]||"📋"}</span>
            <div>
              <div style={{ fontWeight:500, fontSize:15 }}>{g.meteo}</div>
              <div style={{ fontSize:13, color:T.txt2 }}>{g.data}{(g.tempMin||g.tempMax)?` • ${g.tempMin||"?"}°/${g.tempMax||"?"}°C`:""}</div>
              <div style={{ display:"flex", gap:6, marginTop:6, flexWrap:"wrap" }}>
                {g.sospeso&&<Badge color="yellow">Sospeso</Badge>}
                {g.firmaDL&&g.firmaImpresa&&<Badge color="green">Firmato</Badge>}
                <Badge>{g.operaiPresenti?.length||0} operai</Badge>
                <Badge>{g.mezziUsati?.length||0} mezzi</Badge>
              </div>
            </div>
          </div>
          <Card>
            <STitle>Cantiere</STitle>
            <KV label="Oggetto" value={cantiere?.oggetto}/>
            <KV label="Stazione" value={cantiere?.stazione}/>
            <KV label="DL" value={cantiere?.dl}/>
          </Card>
          {g.lavorazioni&&<Card><STitle>Lavorazioni</STitle><p style={{ fontSize:13, margin:0, whiteSpace:"pre-wrap" }}>{g.lavorazioni}</p></Card>}
          {g.photos?.length>0&&<Card><STitle>Foto ({g.photos.length})</STitle><div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>{g.photos.map(p=><img key={p.id} src={p.data} alt={p.name} style={{ width:"100%", borderRadius:"var(--border-radius-md)" }}/>)}</div></Card>}
        </>}

        {tab==="operai"&&<>
          {opGruppi.length===0&&<Empty>Nessun operaio registrato.</Empty>}
          {opGruppi.map(grp=>(
            <div key={grp.id} style={{ marginBottom:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                {grp.id!=="__none__"&&<DittaChip nome={grp.label} size={24}/>}
                <span style={{ fontWeight:500, fontSize:13 }}>{grp.label}</span>
                <Badge color="blue">{grp.items.length}</Badge>
              </div>
              <Card style={{ padding:"4px 14px" }}>
                {grp.items.map((o,i)=>(
                  <div key={o.id} style={{ display:"flex", alignItems:"center", borderBottom:i<grp.items.length-1?`0.5px solid ${T.border}`:"none", padding:"9px 0" }}>
                    <span style={{ flex:1, fontWeight:500, fontSize:13 }}>{o.nome}</span>
                    <span style={{ fontSize:12, color:T.txt2, marginRight:12 }}>{o.qualifica}</span>
                    <Badge>{o.ore}h</Badge>
                  </div>
                ))}
              </Card>
            </div>
          ))}
        </>}

        {tab==="mezzi"&&<>
          {mGruppi.length===0&&<Empty>Nessun mezzo registrato.</Empty>}
          {mGruppi.map(grp=>(
            <div key={grp.id} style={{ marginBottom:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                {grp.id!=="__none__"&&<DittaChip nome={grp.label} size={24}/>}
                <span style={{ fontWeight:500, fontSize:13 }}>{grp.label}</span>
                <Badge>{grp.items.length}</Badge>
              </div>
              <Card style={{ padding:"4px 14px" }}>
                {grp.items.map((m,i)=>(
                  <div key={m.id} style={{ padding:"9px 0", borderBottom:i<grp.items.length-1?`0.5px solid ${T.border}`:"none" }}>
                    <div style={{ fontWeight:500, fontSize:13 }}>{m.nome}</div>
                    <div style={{ fontSize:11, color:T.txt2 }}>{m.tipo}{m.modello?` • ${m.modello}`:""}{m.targa?` • ${m.targa}`:""}</div>
                  </div>
                ))}
              </Card>
            </div>
          ))}
        </>}

        {tab==="sopralluoghi"&&<>
          {!g.sopralluoghi?.length&&<Empty>Nessun sopralluogo registrato.</Empty>}
          {g.sopralluoghi?.map(s=>(
            <Card key={s.id}>
              <div style={{ fontWeight:500, marginBottom:8 }}>{s.soggetto}{s.ente?` — ${s.ente}`:""}</div>
              <KV label="Ingresso" value={s.oraIngresso}/><KV label="Uscita" value={s.oraUscita}/>
              <KV label="Finalità" value={s.finalita}/>
              {s.prescrizioni&&<p style={{ fontSize:13, margin:"8px 0 0", whiteSpace:"pre-wrap" }}>{s.prescrizioni}</p>}
              <div style={{ marginTop:8 }}>
                {s.esito==="Positivo"&&<Badge color="green">Positivo</Badge>}
                {s.esito==="Positivo con riserve"&&<Badge color="yellow">Positivo con riserve</Badge>}
                {s.esito==="Negativo/Sospensione"&&<Badge color="red">Negativo/Sospensione</Badge>}
              </div>
            </Card>
          ))}
        </>}

        {tab==="sosp"&&<>
          <Card><STitle>Sospensione</STitle>{g.sospeso?<><KV label="Stato" value="Sospeso"/><KV label="Causa" value={g.causaSosp==="Altro"?g.altroMotivo:g.causaSosp}/></>:<Empty>Nessuna sospensione.</Empty>}</Card>
          <Card><STitle>Ripresa</STitle>{g.ripresa?<><KV label="Data" value={g.dataRipresa}/><KV label="Motivazione" value={g.motivoRipresa}/></>:<Empty>Nessuna ripresa registrata.</Empty>}</Card>
        </>}

        {tab==="riserve"&&<>
          <Card>
            <STitle>Riserve dell'impresa</STitle>
            {!g.riserve?.length&&<p style={{ fontSize:13, color:T.txt3, margin:0 }}>Nessuna riserva.</p>}
            {g.riserve?.map(r=>(
              <div key={r.id} style={{ borderBottom:`0.5px solid ${T.border}`, padding:"8px 0" }}>
                <div style={{ fontSize:11, color:T.txt3 }}>{r.data}</div>
                <div style={{ fontSize:13, marginTop:2 }}>{r.testo}</div>
              </div>
            ))}
          </Card>
          {!isDL&&!g.firmaImpresa&&<>
            <textarea value={riserva} onChange={e=>setRiserva(e.target.value)} rows={3} placeholder="Scrivi una riserva..." style={{ ...inputFull, marginBottom:8, resize:"vertical" }}/>
            <Btn full onClick={()=>{ if(!riserva.trim())return; onUpdate({riserve:[...(g.riserve||[]),{id:genId(),testo:riserva.trim(),data:today()}]}); setRiserva(""); }}>Aggiungi riserva</Btn>
          </>}
        </>}

        {tab==="firme"&&<>
          <Card>
            {[{label:"Direzione Lavori",key:"firmaDL",mine:isDL},{label:"Impresa esecutrice",key:"firmaImpresa",mine:!isDL}].map(({label,key,mine})=>(
              <div key={key} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0", borderBottom:`0.5px solid ${T.border}` }}>
                <span style={{ fontSize:13 }}>{label}</span>
                {g[key]?<Badge color="green">Firmato</Badge>:mine?<Btn small onClick={()=>onUpdate({[key]:true})}>Firma ora</Btn>:<span style={{ fontSize:12, color:T.txt3 }}>In attesa</span>}
              </div>
            ))}
          </Card>
          {g.firmaDL&&g.firmaImpresa&&<>
            <div style={{ background:T.successLight, borderRadius:"var(--border-radius-md)", padding:"10px 14px", marginBottom:12, fontSize:13, color:T.success, textAlign:"center" }}>Firmato da entrambe le parti</div>
            <Btn full onClick={exportPDF}>Esporta PDF completo</Btn>
          </>}
          {(!g.firmaDL||!g.firmaImpresa)&&<p style={{ fontSize:12, color:T.txt3, textAlign:"center", marginTop:8 }}>Il PDF sarà disponibile dopo la firma di entrambe le parti.</p>}
        </>}
      </div>
    </div>
  );
}

/* ── PDF ── */
function buildPDF(g,c,ditte=[]) {
  const sec=(t,b)=>`<div class="s"><h3>${t}</h3><div class="sb">${b}</div></div>`;
  const row=(l,v)=>v?`<tr><td class="l">${l}</td><td>${v}</td></tr>`:"";
  const opG=groupByDitta(g.operaiPresenti||[],ditte);
  const mG=groupByDitta(g.mezziUsati||[],ditte);
  const opH=opG.map(grp=>`<b>🏢 ${grp.label}</b><table><tr><th>Nome</th><th>Qualifica</th><th>Ore</th></tr>${grp.items.map(o=>`<tr><td>${o.nome}</td><td>${o.qualifica}</td><td>${o.ore}h</td></tr>`).join("")}</table>`).join("")||"<p>Nessuno</p>";
  const mH=mG.map(grp=>`<b>🏢 ${grp.label}</b><table>${grp.items.map(m=>`<tr><td>${m.nome}</td><td>${m.tipo}</td><td>${m.targa||""}</td></tr>`).join("")}</table>`).join("")||"<p>Nessuno</p>";
  const soprH=g.sopralluoghi?.map(s=>`<b>${s.soggetto}${s.ente?` — ${s.ente}`:""}</b><table>${row("Ingresso",s.oraIngresso)+row("Uscita",s.oraUscita)+row("Finalità",s.finalita)+row("Esito",s.esito)}</table>${s.prescrizioni?`<p>${s.prescrizioni}</p>`:""}`).join("")||"<p>Nessuno</p>";
  const rH=g.riserve?.map(r=>`<p><small>${r.data}</small><br>${r.testo}</p>`).join("")||"<p>Nessuna.</p>";
  const pH=g.photos?.map(p=>`<img src="${p.data}" style="max-width:45%;margin:4px"/>`).join("")||"";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Giornale n.${g.numero}</title><style>body{font-family:Arial,sans-serif;font-size:12px;color:#222;margin:20px}h1{text-align:center;font-size:16px}h2{text-align:center;font-size:13px;color:#555;margin-bottom:16px}h3{background:#2563EB;color:#fff;font-size:13px;padding:5px 10px;margin:0}.s{border:1px solid #ccc;border-radius:4px;margin-bottom:12px;overflow:hidden}.sb{padding:8px 10px}table{width:100%;border-collapse:collapse}td,th{padding:4px 6px;border-bottom:1px solid #eee;text-align:left}td.l{color:#666;width:45%}.fg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fb{border:1px solid #999;padding:10px;min-height:44px;border-radius:3px;margin-top:4px}</style></head><body>
<h1>Giornale dei Lavori Pubblici</h1><h2>N. ${g.numero} — ${g.data}</h2>
${sec("Cantiere",`<table>${row("Oggetto",c?.oggetto)+row("Stazione",c?.stazione)+row("RUP",c?.rup)+row("DL",c?.dl)+row("Impresa",c?.impresa)+row("CIG",c?.cig)+row("CUP",c?.cup)}</table>`)}
${sec("Lavorazioni",`<p style="white-space:pre-wrap">${g.lavorazioni||"—"}</p>`)}
${sec("Operai presenti",opH)}
${sec("Mezzi utilizzati",mH)}
${g.sospeso?sec("Sospensione",`<table>${row("Causa",g.causaSosp==="Altro"?g.altroMotivo:g.causaSosp)}</table>`):""}
${g.ripresa?sec("Ripresa",`<table>${row("Data",g.dataRipresa)+row("Motivazione",g.motivoRipresa)}</table>`):""}
${sec("Sopralluoghi",soprH)}${sec("Riserve",rH)}
${pH?sec("Foto",`<div style="display:flex;flex-wrap:wrap">${pH}</div>`):""}
${sec("Firme",`<div class="fg"><div><b>Direzione Lavori</b><div class="fb">${g.firmaDL?"<b>FIRMATO</b>":""}<br>${c?.dl||""}</div></div><div><b>Impresa</b><div class="fb">${g.firmaImpresa?"<b>FIRMATO</b>":""}<br>${c?.impresa||""}</div></div></div>`)}
</body></html>`;
}