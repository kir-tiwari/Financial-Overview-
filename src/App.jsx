/**
 * FinanceIQ Dashboard
 * ─────────────────────────────────────────────────────────────
 * ✅ 1.  Dashboard Overview with Summary Cards
 * ✅ 2.  Time-Based Visualization   (Balance Trend – Area Chart)
 * ✅ 3.  Categorical Visualization  (Spending Breakdown – Pie + Bar)
 * ✅ 4.  Transaction List with Details (date, amount, category, type, desc)
 * ✅ 5.  Transaction Filtering      (by category + type)
 * ✅ 6.  Transaction Sorting & Search (click column headers + search bar)
 * ✅ 7.  Role-Based UI              (Viewer read-only | Admin add/edit/delete)
 * ✅ 8.  Insights Section           (top category, savings rate, monthly delta, avg spend)
 * ✅ 9.  State Management           (React Context + useReducer)
 * ✅ 10. Responsive Design          (mobile sidebar drawer, stacked layouts, media queries)
 */

import { useState, useMemo, useEffect, useReducer, useContext, createContext, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

/* ══════════════════════════════════════════════════════════════
   DESIGN TOKENS
══════════════════════════════════════════════════════════════ */
const T = {
  bg:      "#04060f",
  surface: "rgba(255,255,255,0.03)",
  border:  "rgba(255,255,255,0.07)",
  hi:      "rgba(99,210,255,0.25)",
  cyan:    "#63d2ff",
  violet:  "#a78bfa",
  green:   "#34d399",
  pink:    "#f472b6",
  amber:   "#fbbf24",
  text:    "#f1f5f9",
  muted:   "#64748b",
};

const PIE_COLORS = [T.cyan,T.violet,T.pink,T.green,T.amber,"#fb923c","#38bdf8","#c084fc"];
const CAT_COLOR  = {Income:T.amber,Housing:T.cyan,Food:T.pink,Entertainment:T.green,Transport:T.violet,Health:"#fb923c",Education:"#38bdf8",Utilities:T.amber,Shopping:"#c084fc",Travel:T.green};
const CAT_ICON   = {Income:"💰",Housing:"🏠",Food:"🍜",Entertainment:"🎬",Transport:"🚗",Health:"❤️",Education:"📚",Utilities:"⚡",Shopping:"🛍️",Travel:"✈️"};
const CATEGORIES = ["All","Income","Housing","Food","Entertainment","Transport","Health","Education","Utilities","Shopping","Travel"];
const MONTHS     = ["Jan 2025","Feb 2025","Mar 2025"];
const MMAP       = {Jan:"01",Feb:"02",Mar:"03"};

/* ══════════════════════════════════════════════════════════════
   MOCK DATA
══════════════════════════════════════════════════════════════ */
const SEED = [
  {id:1, date:"2025-01-03",desc:"Salary Deposit",       category:"Income",        amount:85000,type:"income"},
  {id:2, date:"2025-01-05",desc:"Rent Payment",         category:"Housing",       amount:22000,type:"expense"},
  {id:3, date:"2025-01-07",desc:"Grocery Store",        category:"Food",          amount:3200, type:"expense"},
  {id:4, date:"2025-01-10",desc:"Netflix Subscription", category:"Entertainment", amount:499,  type:"expense"},
  {id:5, date:"2025-01-12",desc:"Freelance Project",    category:"Income",        amount:18000,type:"income"},
  {id:6, date:"2025-01-15",desc:"Fuel & Transport",     category:"Transport",     amount:2800, type:"expense"},
  {id:7, date:"2025-01-18",desc:"Restaurant Dinner",    category:"Food",          amount:1850, type:"expense"},
  {id:8, date:"2025-01-20",desc:"Medical Checkup",      category:"Health",        amount:1200, type:"expense"},
  {id:9, date:"2025-01-22",desc:"Online Course",        category:"Education",     amount:2999, type:"expense"},
  {id:10,date:"2025-01-25",desc:"Electricity Bill",     category:"Utilities",     amount:1800, type:"expense"},
  {id:11,date:"2025-02-03",desc:"Salary Deposit",       category:"Income",        amount:85000,type:"income"},
  {id:12,date:"2025-02-06",desc:"Rent Payment",         category:"Housing",       amount:22000,type:"expense"},
  {id:13,date:"2025-02-08",desc:"Grocery Store",        category:"Food",          amount:4100, type:"expense"},
  {id:14,date:"2025-02-11",desc:"Spotify + Apps",       category:"Entertainment", amount:699,  type:"expense"},
  {id:15,date:"2025-02-14",desc:"Valentine Dinner",     category:"Food",          amount:3500, type:"expense"},
  {id:16,date:"2025-02-17",desc:"Bonus Income",         category:"Income",        amount:12000,type:"income"},
  {id:17,date:"2025-02-20",desc:"Mobile Recharge",      category:"Utilities",     amount:599,  type:"expense"},
  {id:18,date:"2025-02-23",desc:"Gym Membership",       category:"Health",        amount:1500, type:"expense"},
  {id:19,date:"2025-02-25",desc:"Clothing Shopping",    category:"Shopping",      amount:5600, type:"expense"},
  {id:20,date:"2025-03-03",desc:"Salary Deposit",       category:"Income",        amount:85000,type:"income"},
  {id:21,date:"2025-03-05",desc:"Rent Payment",         category:"Housing",       amount:22000,type:"expense"},
  {id:22,date:"2025-03-07",desc:"Grocery Store",        category:"Food",          amount:3800, type:"expense"},
  {id:23,date:"2025-03-10",desc:"Freelance Project",    category:"Income",        amount:24000,type:"income"},
  {id:24,date:"2025-03-14",desc:"Weekend Trip",         category:"Travel",        amount:8500, type:"expense"},
  {id:25,date:"2025-03-18",desc:"Fuel & Transport",     category:"Transport",     amount:2400, type:"expense"},
  {id:26,date:"2025-03-22",desc:"Electronics",          category:"Shopping",      amount:12000,type:"expense"},
  {id:27,date:"2025-03-28",desc:"Internet Bill",        category:"Utilities",     amount:1299, type:"expense"},
];

/* ══════════════════════════════════════════════════════════════
   ✅ #9  STATE MANAGEMENT — React Context + useReducer
══════════════════════════════════════════════════════════════ */
const AppContext = createContext(null);

const initialState = {
  transactions: (() => { try { const s=localStorage.getItem("fiq_v4"); return s?JSON.parse(s):SEED; } catch{return SEED;} })(),
  role:         "viewer",   // "viewer" | "admin"
  activeTab:    "overview", // "overview" | "transactions" | "insights"
  search:       "",
  filterCat:    "All",
  filterType:   "All",
  sortKey:      "date",
  sortDir:      "desc",
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_TAB":        return {...state, activeTab:action.payload};
    case "SET_ROLE":       return {...state, role:action.payload};
    case "SET_SEARCH":     return {...state, search:action.payload};
    case "SET_FILTER_CAT": return {...state, filterCat:action.payload};
    case "SET_FILTER_TYPE":return {...state, filterType:action.payload};
    case "TOGGLE_SORT":    return {...state,
                             sortKey:action.payload,
                             sortDir:state.sortKey===action.payload ? (state.sortDir==="asc"?"desc":"asc") : "desc"
                           };
    case "ADD_TXN":        return {...state, transactions:[action.payload,...state.transactions]};
    case "EDIT_TXN":       return {...state, transactions:state.transactions.map(t=>t.id===action.payload.id?action.payload:t)};
    case "DELETE_TXN":     return {...state, transactions:state.transactions.filter(t=>t.id!==action.payload)};
    case "RESET":          return {...state, transactions:SEED};
    default: return state;
  }
}

function AppProvider({children}) {
  const [state, dispatch] = useReducer(reducer, initialState);
  useEffect(()=>{ try{localStorage.setItem("fiq_v4",JSON.stringify(state.transactions));}catch{} },[state.transactions]);
  return <AppContext.Provider value={{state,dispatch}}>{children}</AppContext.Provider>;
}

const useApp = () => useContext(AppContext);

/* ══════════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════════ */
const fmt     = n => "₹"+Number(n).toLocaleString("en-IN");
const fmtDate = d => new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});

function computeSummary(txns){
  const income =txns.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const expense=txns.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  return {income,expense,balance:income-expense};
}
function computeMonthly(txns){
  return MONTHS.map(m=>{
    const [mon,yr]=m.split(" ");
    const sl=txns.filter(t=>t.date.startsWith(`${yr}-${MMAP[mon]}`));
    const income=sl.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
    const expense=sl.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
    return {month:mon,income,expense,balance:income-expense};
  });
}
function computeCatBreakdown(txns){
  const map={};
  txns.filter(t=>t.type==="expense").forEach(t=>{map[t.category]=(map[t.category]||0)+t.amount;});
  return Object.entries(map).sort((a,b)=>b[1]-a[1]).map(([name,value])=>({name,value}));
}

/* ══════════════════════════════════════════════════════════════
   GLOBAL CSS (injected once)
══════════════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Inter:wght@300;400;500;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body{background:${T.bg};color:${T.text};font-family:'Inter',sans-serif;min-height:100vh;}
::-webkit-scrollbar{width:4px;height:4px;}
::-webkit-scrollbar-track{background:transparent;}
::-webkit-scrollbar-thumb{background:rgba(99,210,255,.18);border-radius:4px;}
input,select,button{font-family:'Inter',sans-serif;}
input::placeholder{color:${T.muted};}
input[type=date]::-webkit-calendar-picker-indicator{filter:invert(.4);}
option{background:#0a0f1e;}

@keyframes fadeUp{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);}}
@keyframes pulseRing{0%{transform:scale(1);opacity:.7;}100%{transform:scale(2.4);opacity:0;}}
@keyframes orb1{0%,100%{transform:translate(0,0);}33%{transform:translate(60px,-45px);}66%{transform:translate(-35px,55px);}}
@keyframes orb2{0%,100%{transform:translate(0,0);}33%{transform:translate(-55px,35px);}66%{transform:translate(45px,-65px);}}
@keyframes slideIn{from{transform:translateX(-100%);}to{transform:translateX(0);}}

.fu {animation:fadeUp .4s ease both;}
.fu1{animation:fadeUp .4s .06s ease both;}
.fu2{animation:fadeUp .4s .12s ease both;}
.fu3{animation:fadeUp .4s .18s ease both;}
.fu4{animation:fadeUp .4s .24s ease both;}
.fu5{animation:fadeUp .4s .30s ease both;}

.card{
  background:rgba(255,255,255,.03);
  border:1px solid rgba(255,255,255,.07);
  border-radius:20px;
  backdrop-filter:blur(14px);
  transition:border-color .2s,box-shadow .2s,transform .2s;
}
.card:hover{
  border-color:rgba(99,210,255,.18);
  box-shadow:0 0 40px rgba(99,210,255,.055);
  transform:translateY(-1px);
}
.btn-ghost{
  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);
  color:${T.muted};border-radius:10px;padding:9px 16px;cursor:pointer;font-size:13px;
  transition:all .18s;white-space:nowrap;
}
.btn-ghost:hover{border-color:rgba(99,210,255,.3);color:${T.cyan};background:rgba(99,210,255,.07);}
.btn-primary{
  background:linear-gradient(135deg,${T.cyan},${T.violet});border:none;color:#04060f;
  font-weight:700;font-family:'Syne',sans-serif;font-size:13px;border-radius:10px;
  padding:9px 20px;cursor:pointer;transition:opacity .18s,transform .18s;white-space:nowrap;
}
.btn-primary:hover{opacity:.85;transform:translateY(-1px);}
.btn-primary:disabled{opacity:.35;cursor:not-allowed;transform:none;}
.btn-danger{
  background:transparent;border:1px solid rgba(244,114,182,.25);color:${T.pink};
  border-radius:7px;padding:4px 10px;cursor:pointer;font-size:12px;
  transition:all .15s;white-space:nowrap;
}
.btn-danger:hover{background:rgba(244,114,182,.12);}
.btn-edit{
  background:transparent;border:1px solid rgba(99,210,255,.22);color:${T.cyan};
  border-radius:7px;padding:4px 10px;cursor:pointer;font-size:12px;
  transition:all .15s;white-space:nowrap;
}
.btn-edit:hover{background:rgba(99,210,255,.1);}
.nav-btn{
  display:flex;align-items:center;gap:11px;padding:11px 20px;border:none;
  background:transparent;cursor:pointer;font-size:13.5px;font-weight:500;
  border-left:2px solid transparent;transition:all .15s;text-align:left;width:100%;
  color:${T.muted};
}
.nav-btn:hover{background:rgba(255,255,255,.025);color:${T.text};}
.nav-btn.active{background:rgba(99,210,255,.08);border-left-color:${T.cyan};color:${T.cyan};}
.row-item{transition:background .1s;}
.row-item:hover{background:rgba(255,255,255,.022)!important;}
.field{
  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);
  border-radius:10px;padding:10px 14px;color:${T.text};font-size:13.5px;
  outline:none;transition:border-color .15s,box-shadow .15s;width:100%;
}
.field:focus{border-color:rgba(99,210,255,.3);box-shadow:0 0 0 3px rgba(99,210,255,.08);}
.th{
  cursor:pointer;user-select:none;display:flex;align-items:center;gap:4px;
  font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:1.5px;
  text-transform:uppercase;color:${T.muted};transition:color .12s;
}
.th:hover{color:${T.cyan};}

/* ── ✅ #10 RESPONSIVE ── */
.sidebar{
  width:232px;flex-shrink:0;background:rgba(4,6,15,.65);backdrop-filter:blur(20px);
  border-right:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;
  position:sticky;top:62px;height:calc(100vh - 62px);overflow-y:auto;transition:transform .25s;
}
.main-content{flex:1;padding:36px 40px;overflow-x:hidden;min-width:0;}
.stat-grid{display:flex;gap:16px;flex-wrap:wrap;}
.chart-2col{display:grid;grid-template-columns:2fr 1fr;gap:20px;}
.monthly-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;}
.txn-grid{display:grid;grid-template-columns:110px 1fr 130px 95px 120px 90px;gap:8px;padding:13px 22px;align-items:center;}
.txn-grid-header{display:grid;grid-template-columns:110px 1fr 130px 95px 120px 90px;gap:8px;padding:13px 22px;border-bottom:1px solid rgba(255,255,255,.07);}
.filter-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
.kpi-grid{display:flex;gap:16px;flex-wrap:wrap;}
.mobile-overlay{display:none;}
.hamburger{display:none;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:9px;padding:8px 11px;cursor:pointer;color:${T.muted};font-size:16px;transition:all .15s;}
.hamburger:hover{color:${T.cyan};border-color:rgba(99,210,255,.3);}

@media(max-width:900px){
  .chart-2col{grid-template-columns:1fr;}
  .monthly-grid{grid-template-columns:repeat(2,1fr);}
  .txn-grid{grid-template-columns:90px 1fr 90px 70px;gap:6px;padding:11px 16px;}
  .txn-grid-header{grid-template-columns:90px 1fr 90px 70px;gap:6px;padding:11px 16px;}
  .txn-col-type{display:none;}
  .txn-col-actions{display:none;}
}
@media(max-width:700px){
  .sidebar{
    position:fixed;top:0;left:0;height:100vh;z-index:300;
    transform:translateX(-100%);
  }
  .sidebar.open{transform:translateX(0);animation:slideIn .25s ease;}
  .mobile-overlay{display:block;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:299;backdrop-filter:blur(4px);}
  .hamburger{display:flex;align-items:center;}
  .main-content{padding:20px 16px;}
  .stat-grid{gap:10px;}
  .filter-bar{gap:8px;}
  .monthly-grid{grid-template-columns:1fr;}
  .txn-grid{grid-template-columns:1fr 1fr;gap:4px;padding:10px 14px;}
  .txn-grid-header{display:none;}
  .txn-mobile-card{display:flex!important;}
  .txn-desktop{display:none!important;}
}
@media(max-width:480px){
  .kpi-grid{gap:10px;}
  .main-content{padding:16px 12px;}
}
`;

/* ══════════════════════════════════════════════════════════════
   SUB-COMPONENTS
══════════════════════════════════════════════════════════════ */

function MeshBg() {
  return (
    <div style={{position:"fixed",inset:0,zIndex:0,overflow:"hidden",pointerEvents:"none"}}>
      <div style={{position:"absolute",top:"-20%",left:"-10%",width:700,height:700,borderRadius:"50%",background:"radial-gradient(circle,rgba(99,210,255,.07) 0%,transparent 65%)",animation:"orb1 20s ease-in-out infinite"}}/>
      <div style={{position:"absolute",bottom:"-15%",right:"-5%",width:800,height:800,borderRadius:"50%",background:"radial-gradient(circle,rgba(167,139,250,.07) 0%,transparent 65%)",animation:"orb2 24s ease-in-out infinite"}}/>
      <div style={{position:"absolute",top:"40%",left:"50%",width:500,height:500,borderRadius:"50%",background:"radial-gradient(circle,rgba(52,211,153,.04) 0%,transparent 65%)",animation:"orb1 30s ease-in-out infinite reverse"}}/>
      <div style={{position:"absolute",inset:0,backgroundImage:"linear-gradient(rgba(255,255,255,.012) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.012) 1px,transparent 1px)",backgroundSize:"64px 64px"}}/>
    </div>
  );
}

function StatCard({label,value,sub,color,icon,cls}) {
  return (
    <div className={`card ${cls||""}`} style={{flex:"1 1 180px",padding:"22px 24px",position:"relative",overflow:"hidden",minWidth:0}}>
      <div style={{position:"absolute",top:-25,right:-15,width:110,height:110,borderRadius:"50%",background:`radial-gradient(circle,${color}20 0%,transparent 70%)`,pointerEvents:"none"}}/>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
        <span style={{fontSize:10,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,textTransform:"uppercase",color:T.muted}}>{label}</span>
        <span style={{fontSize:20,opacity:.6}}>{icon}</span>
      </div>
      <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color,lineHeight:1,marginBottom:5,wordBreak:"break-all"}}>{value}</div>
      {sub&&<div style={{fontSize:11.5,color:T.muted,marginTop:4}}>{sub}</div>}
      <div style={{position:"absolute",bottom:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${color}77,transparent)`}}/>
    </div>
  );
}

const GlassTip = ({active,payload,label}) => {
  if(!active||!payload?.length) return null;
  return (
    <div style={{background:"rgba(4,6,15,.96)",border:`1px solid ${T.hi}`,borderRadius:12,padding:"10px 16px",backdropFilter:"blur(20px)",fontFamily:"'JetBrains Mono',monospace",fontSize:12}}>
      <div style={{color:T.cyan,marginBottom:6,fontSize:10,letterSpacing:1}}>{label}</div>
      {payload.map(p=>(
        <div key={p.name} style={{color:p.color,marginBottom:3}}>{p.name}: <span style={{color:T.text,fontWeight:600}}>{fmt(p.value)}</span></div>
      ))}
    </div>
  );
};

function Badge({type}){
  const c={income:{bg:"rgba(52,211,153,.13)",c:T.green},expense:{bg:"rgba(244,114,182,.13)",c:T.pink}};
  const s=c[type]||c.expense;
  return <span style={{background:s.bg,color:s.c,padding:"3px 10px",borderRadius:20,fontSize:11,fontFamily:"'JetBrains Mono',monospace",whiteSpace:"nowrap"}}>{type}</span>;
}

function CatChip({cat}){
  const color=CAT_COLOR[cat]||T.muted;
  return (
    <span style={{display:"inline-flex",alignItems:"center",gap:5,fontSize:12,color}}>
      <span style={{width:6,height:6,borderRadius:"50%",background:color,flexShrink:0,display:"inline-block"}}/>
      {cat}
    </span>
  );
}

function SectionTitle({children,sub}){
  return (
    <div style={{marginBottom:20}}>
      <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:16,fontWeight:700,color:T.text,letterSpacing:-.3}}>{children}</h2>
      {sub&&<p style={{fontSize:12,color:T.muted,marginTop:3}}>{sub}</p>}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   ✅ #7 ROLE-BASED  Transaction Modal (Add + Edit)
══════════════════════════════════════════════════════════════ */
function TxnModal({initial, onSave, onClose}){
  const isEdit = !!initial?.id;
  const blank  = {desc:"",category:"Food",amount:"",type:"expense",date:new Date().toISOString().split("T")[0]};
  const [form, setForm] = useState(initial ? {...initial,amount:String(initial.amount)} : blank);
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const valid=form.desc.trim()&&parseFloat(form.amount)>0&&form.date;

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.8)",zIndex:500,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)",padding:"16px"}} onClick={onClose}>
      <div className="card fu" style={{padding:"30px 28px",width:"min(92vw,440px)",borderColor:T.hi,boxShadow:`0 0 60px rgba(99,210,255,.12)`}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:26}}>
          <div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:T.text}}>{isEdit?"Edit Transaction":"New Transaction"}</div>
            <div style={{fontSize:12,color:T.muted,marginTop:3}}>{isEdit?"Update the details below":"Admin access · fill in details"}</div>
          </div>
          <button onClick={onClose} className="btn-ghost" style={{padding:"6px 10px",fontSize:16}}>✕</button>
        </div>

        {[{label:"Description",key:"desc",type:"text",placeholder:"e.g. Salary, Groceries…"},
          {label:"Amount (₹)",key:"amount",type:"number",placeholder:"0"},
          {label:"Date",key:"date",type:"date",placeholder:""},
        ].map(({label,key,type,placeholder})=>(
          <div key={key} style={{marginBottom:14}}>
            <label style={{display:"block",fontSize:10,fontFamily:"'JetBrains Mono',monospace",letterSpacing:1.5,color:T.muted,textTransform:"uppercase",marginBottom:7}}>{label}</label>
            <input type={type} value={form[key]} placeholder={placeholder} onChange={e=>set(key,e.target.value)} className="field"/>
          </div>
        ))}

        <div style={{marginBottom:14}}>
          <label style={{display:"block",fontSize:10,fontFamily:"'JetBrains Mono',monospace",letterSpacing:1.5,color:T.muted,textTransform:"uppercase",marginBottom:7}}>Category</label>
          <select value={form.category} onChange={e=>set("category",e.target.value)} className="field" style={{cursor:"pointer",appearance:"none"}}>
            {CATEGORIES.filter(c=>c!=="All").map(c=><option key={c}>{c}</option>)}
          </select>
        </div>

        <div style={{marginBottom:26}}>
          <label style={{display:"block",fontSize:10,fontFamily:"'JetBrains Mono',monospace",letterSpacing:1.5,color:T.muted,textTransform:"uppercase",marginBottom:10}}>Type</label>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {["income","expense"].map(t=>(
              <button key={t} onClick={()=>set("type",t)}
                style={{padding:"10px",borderRadius:10,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:13,transition:"all .15s",
                  border:`1px solid ${form.type===t?(t==="income"?T.green:T.pink)+"88":"rgba(255,255,255,.07)"}`,
                  background:form.type===t?(t==="income"?"rgba(52,211,153,.1)":"rgba(244,114,182,.1)"):"transparent",
                  color:form.type===t?(t==="income"?T.green:T.pink):T.muted,
                }}>
                {t==="income"?"↑ Income":"↓ Expense"}
              </button>
            ))}
          </div>
        </div>

        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} className="btn-ghost" style={{flex:1}}>Cancel</button>
          <button disabled={!valid} onClick={()=>{ if(!valid)return; onSave({...form,amount:parseFloat(form.amount),id:isEdit?initial.id:Date.now()}); onClose(); }} className="btn-primary" style={{flex:2}}>
            {isEdit?"Update Transaction":"Save Transaction"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   SIDEBAR COMPONENT
══════════════════════════════════════════════════════════════ */
function Sidebar({open, onClose}){
  const {state,dispatch}=useApp();
  const summary=useMemo(()=>computeSummary(state.transactions),[state.transactions]);
  const savePct=useMemo(()=>{ const s=computeSummary(state.transactions); return s.income>0?Math.min(100,(s.balance/s.income)*100):0; },[state.transactions]);
  const r=28, circ=2*Math.PI*r;
  const savingsRate=(savePct).toFixed(1);

  const NAV=[{id:"overview",label:"Overview",icon:"◈"},{id:"transactions",label:"Transactions",icon:"≡"},{id:"insights",label:"Insights",icon:"◉"}];

  return (
    <>
      {open&&<div className="mobile-overlay" onClick={onClose}/>}
      <aside className={`sidebar${open?" open":""}`}>
        {/* Mobile close */}
        <div style={{display:"none"}} className="mobile-only-close">
          <button onClick={onClose} className="btn-ghost" style={{margin:"12px 16px 0",padding:"7px 12px",fontSize:12}}>✕ Close</button>
        </div>

        <div style={{padding:"22px 0 12px"}}>
          <div style={{padding:"0 20px",marginBottom:10}}>
            <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase"}}>Navigation</div>
          </div>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>{dispatch({type:"SET_TAB",payload:n.id});onClose();}} className={`nav-btn${state.activeTab===n.id?" active":""}`}>
              <span style={{fontSize:15,opacity:.8}}>{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </div>

        <div style={{height:1,background:T.border,margin:"4px 16px"}}/>

        {/* Mini stats */}
        <div style={{padding:"16px 16px 0"}}>
          <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase",marginBottom:13}}>Quick Summary</div>
          {[{l:"Net Balance",v:fmt(summary.balance),c:T.cyan},{l:"Total Income",v:fmt(summary.income),c:T.green},{l:"Total Spent",v:fmt(summary.expense),c:T.pink}].map(s=>(
            <div key={s.l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:11}}>
              <span style={{fontSize:12,color:T.muted}}>{s.l}</span>
              <span style={{fontSize:12,fontFamily:"'JetBrains Mono',monospace",fontWeight:600,color:s.c}}>{s.v}</span>
            </div>
          ))}
        </div>

        {/* Savings ring */}
        <div style={{margin:"14px 14px 0",padding:"14px 16px",background:T.surface,borderRadius:14,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:14}}>
          <svg width={66} height={66} style={{flexShrink:0}}>
            <circle cx={33} cy={33} r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth={5}/>
            <circle cx={33} cy={33} r={r} fill="none" stroke={T.cyan} strokeWidth={5}
              strokeDasharray={circ} strokeDashoffset={circ*(1-savePct/100)}
              strokeLinecap="round" transform="rotate(-90 33 33)"
              style={{transition:"stroke-dashoffset 1s ease"}}/>
            <text x={33} y={37} textAnchor="middle" fill={T.text} fontSize={12} fontFamily="'Syne',sans-serif" fontWeight={700}>{savingsRate}%</text>
          </svg>
          <div>
            <div style={{fontSize:13,fontFamily:"'Syne',sans-serif",fontWeight:700,color:T.text}}>Savings</div>
            <div style={{fontSize:11,color:T.muted,marginTop:2}}>of income saved</div>
          </div>
        </div>

        <div style={{flex:1}}/>

        {/* Role switcher — ✅ #7 RBAC */}
        <div style={{margin:"0 14px 18px",padding:"14px 16px",background:state.role==="admin"?"rgba(99,210,255,.06)":T.surface,borderRadius:14,border:`1px solid ${state.role==="admin"?T.hi:T.border}`,transition:"all .2s"}}>
          <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase",marginBottom:10}}>Access Role</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
            {[{v:"viewer",l:"Viewer",icon:"👁",c:T.violet},{v:"admin",l:"Admin",icon:"⚙",c:T.cyan}].map(opt=>(
              <button key={opt.v} onClick={()=>dispatch({type:"SET_ROLE",payload:opt.v})}
                style={{padding:"8px 4px",borderRadius:9,cursor:"pointer",fontSize:11.5,fontFamily:"'Syne',sans-serif",fontWeight:700,transition:"all .15s",
                  border:`1px solid ${state.role===opt.v?opt.c+"66":T.border}`,
                  background:state.role===opt.v?`${opt.c}11`:"transparent",
                  color:state.role===opt.v?opt.c:T.muted,
                }}>
                {opt.icon} {opt.l}
              </button>
            ))}
          </div>
          {/* Role badge */}
          <div style={{marginTop:10,padding:"6px 10px",borderRadius:8,background:state.role==="admin"?"rgba(99,210,255,.08)":"rgba(167,139,250,.08)",fontSize:11,color:state.role==="admin"?T.cyan:T.violet,fontFamily:"'JetBrains Mono',monospace",textAlign:"center"}}>
            {state.role==="admin"?"✓ Can add, edit & delete":"✓ Read-only access"}
          </div>
        </div>
      </aside>
    </>
  );
}

/* ══════════════════════════════════════════════════════════════
   OVERVIEW TAB
══════════════════════════════════════════════════════════════ */
function OverviewTab(){
  const {state}=useApp();
  const summary  =useMemo(()=>computeSummary(state.transactions),[state.transactions]);
  const monthly  =useMemo(()=>computeMonthly(state.transactions),[state.transactions]);
  const catBreak =useMemo(()=>computeCatBreakdown(state.transactions),[state.transactions]);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:28}}>
      <div className="fu">
        <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,letterSpacing:-.8,color:T.text}}>Financial Overview</h1>
        <p style={{fontSize:13,color:T.muted,marginTop:5}}>Q1 2025 · January through March</p>
      </div>

      {/* ✅ #1 Summary Cards */}
      <div className="stat-grid">
        <StatCard label="Net Balance"   value={fmt(summary.balance)} sub="Income minus expenses"   color={T.cyan}   icon="◈" cls="fu1"/>
        <StatCard label="Total Income"  value={fmt(summary.income)}  sub="All income transactions" color={T.green}  icon="↑" cls="fu2"/>
        <StatCard label="Total Spent"   value={fmt(summary.expense)} sub="All expense transactions" color={T.pink}  icon="↓" cls="fu3"/>
        <StatCard label="Transactions"  value={state.transactions.length} sub="Recorded entries"   color={T.violet} icon="≡" cls="fu4"/>
      </div>

      {/* ✅ #2 Time-based + ✅ #3 Categorical charts */}
      <div className="chart-2col fu2">
        {/* Balance Trend – Area Chart */}
        <div className="card" style={{padding:"26px 22px 18px",minWidth:0}}>
          <SectionTitle sub="Income, expenses and net balance per month">Balance Trend</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthly}>
              <defs>
                {[["cg",T.cyan],["gg",T.green],["pg",T.pink]].map(([id,c])=>(
                  <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={c} stopOpacity={.22}/>
                    <stop offset="95%" stopColor={c} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)"/>
              <XAxis dataKey="month" tick={{fill:T.muted,fontSize:12}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:T.muted,fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+(v/1000)+"k"}/>
              <Tooltip content={<GlassTip/>}/>
              <Area type="monotone" dataKey="income"  name="Income"  stroke={T.green} fill="url(#gg)" strokeWidth={2}/>
              <Area type="monotone" dataKey="expense" name="Expense" stroke={T.pink}  fill="url(#pg)" strokeWidth={2}/>
              <Area type="monotone" dataKey="balance" name="Balance" stroke={T.cyan}  fill="url(#cg)" strokeWidth={2.5}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Spending Breakdown – Pie (categorical) */}
        <div className="card" style={{padding:"26px 20px 18px"}}>
          <SectionTitle sub="Category spending share">Spending Mix</SectionTitle>
          <ResponsiveContainer width="100%" height={190}>
            <PieChart>
              <Pie data={catBreak} cx="50%" cy="50%" innerRadius={52} outerRadius={76} dataKey="value" paddingAngle={3}>
                {catBreak.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} stroke="none"/>)}
              </Pie>
              <Tooltip formatter={v=>fmt(v)} contentStyle={{background:"rgba(4,6,15,.95)",border:`1px solid ${T.hi}`,borderRadius:10,fontSize:12,fontFamily:"'JetBrains Mono',monospace"}}/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",flexWrap:"wrap",gap:"5px 10px",marginTop:6}}>
            {catBreak.slice(0,6).map((c,i)=>(
              <div key={c.name} style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:T.muted}}>
                <div style={{width:7,height:7,borderRadius:2,background:PIE_COLORS[i%PIE_COLORS.length],flexShrink:0}}/>
                {c.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bar chart – monthly comparison */}
      <div className="card fu4" style={{padding:"26px 22px 18px"}}>
        <SectionTitle sub="Month-by-month income vs spending">Monthly Comparison</SectionTitle>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={monthly} barCategoryGap="35%">
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)"/>
            <XAxis dataKey="month" tick={{fill:T.muted,fontSize:12}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:T.muted,fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+(v/1000)+"k"}/>
            <Tooltip content={<GlassTip/>}/>
            <Bar dataKey="income"  name="Income"  fill={T.green} radius={[6,6,0,0]}/>
            <Bar dataKey="expense" name="Expense" fill={T.pink}  radius={[6,6,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   TRANSACTIONS TAB
   ✅ #4 Transaction List  ✅ #5 Filtering  ✅ #6 Sort & Search
══════════════════════════════════════════════════════════════ */
function TransactionsTab(){
  const {state,dispatch}=useApp();
  const [editTxn,setEditTxn]=useState(null);
  const [showAdd,setShowAdd]=useState(false);

  const filtered=useMemo(()=>{
    let arr=[...state.transactions];
    if(state.filterCat!=="All")  arr=arr.filter(t=>t.category===state.filterCat);
    if(state.filterType!=="All") arr=arr.filter(t=>t.type===state.filterType);
    if(state.search) arr=arr.filter(t=>
      t.desc.toLowerCase().includes(state.search.toLowerCase())||
      t.category.toLowerCase().includes(state.search.toLowerCase())
    );
    arr.sort((a,b)=>{
      let va=a[state.sortKey],vb=b[state.sortKey];
      if(state.sortKey==="amount"){va=+va;vb=+vb;}
      if(va<vb) return state.sortDir==="asc"?-1:1;
      if(va>vb) return state.sortDir==="asc"?1:-1;
      return 0;
    });
    return arr;
  },[state]);

  const SortIcon=({k})=>(
    <span style={{opacity:state.sortKey===k?1:.25}}>{state.sortKey===k?(state.sortDir==="asc"?"↑":"↓"):"↕"}</span>
  );

  const exportCSV=()=>{
    const rows=["Date,Description,Category,Type,Amount",...state.transactions.map(t=>`${t.date},${t.desc},${t.category},${t.type},${t.amount}`)].join("\n");
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([rows],{type:"text/csv"})); a.download="transactions.csv"; a.click();
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      <div className="fu" style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div>
          <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,letterSpacing:-.8,color:T.text}}>Transactions</h1>
          <p style={{fontSize:13,color:T.muted,marginTop:5}}>All recorded financial activity</p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {state.role==="admin"&&<button onClick={()=>setShowAdd(true)} className="btn-primary">+ Add</button>}
          <button onClick={exportCSV} className="btn-ghost" style={{fontSize:12}}>↓ CSV</button>
        </div>
      </div>

      {/* ✅ #5 Filtering + ✅ #6 Search */}
      <div className="filter-bar fu1">
        <div style={{position:"relative",flex:"2 1 180px"}}>
          <span style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",color:T.muted,fontSize:14,pointerEvents:"none"}}>⌕</span>
          <input placeholder="Search transactions…" value={state.search} onChange={e=>dispatch({type:"SET_SEARCH",payload:e.target.value})} className="field" style={{paddingLeft:36}}/>
        </div>
        <select value={state.filterCat}  onChange={e=>dispatch({type:"SET_FILTER_CAT",payload:e.target.value})}  className="field" style={{flex:"1 1 120px",cursor:"pointer",appearance:"none"}}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        <select value={state.filterType} onChange={e=>dispatch({type:"SET_FILTER_TYPE",payload:e.target.value})} className="field" style={{flex:"0 1 110px",cursor:"pointer",appearance:"none"}}>{["All","income","expense"].map(t=><option key={t}>{t}</option>)}</select>
      </div>

      <div className="fu1" style={{fontSize:11,color:T.muted,fontFamily:"'JetBrains Mono',monospace"}}>
        Showing {filtered.length} of {state.transactions.length} transactions
        {(state.filterCat!=="All"||state.filterType!=="All"||state.search)&&(
          <button onClick={()=>{dispatch({type:"SET_FILTER_CAT",payload:"All"});dispatch({type:"SET_FILTER_TYPE",payload:"All"});dispatch({type:"SET_SEARCH",payload:""}); }} style={{marginLeft:12,background:"transparent",border:"none",color:T.cyan,cursor:"pointer",fontSize:11,fontFamily:"'JetBrains Mono',monospace",textDecoration:"underline"}}>Clear filters</button>
        )}
      </div>

      {/* ✅ #4 Transaction List */}
      <div className="card fu2" style={{overflow:"hidden"}}>
        {/* Desktop header – ✅ #6 Sorting */}
        <div className="txn-grid-header txn-desktop">
          {[["date","Date"],["desc","Description"],["category","Category"],["type","Type"],["amount","Amount"]].map(([k,l])=>(
            <div key={k} className="th" onClick={()=>dispatch({type:"TOGGLE_SORT",payload:k})}>{l} <SortIcon k={k}/></div>
          ))}
          <div className="th">Actions</div>
        </div>

        {filtered.length===0 ? (
          <div style={{padding:"72px 24px",textAlign:"center"}}>
            <div style={{fontSize:40,opacity:.15,marginBottom:12}}>◎</div>
            <div style={{color:T.muted,fontSize:14,fontFamily:"'Syne',sans-serif",fontWeight:600}}>No transactions found</div>
            <div style={{color:T.muted,fontSize:12,marginTop:6}}>Try adjusting your search or filters</div>
          </div>
        ) : filtered.map((txn,i)=>(
          <div key={txn.id}>
            {/* Desktop row */}
            <div className="txn-grid row-item txn-desktop" style={{borderBottom:i<filtered.length-1?"1px solid rgba(255,255,255,.03)":"none"}}>
              <div style={{fontSize:11,color:T.muted,fontFamily:"'JetBrains Mono',monospace"}}>{fmtDate(txn.date)}</div>
              <div style={{fontSize:13.5,color:T.text,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{txn.desc}</div>
              <div><CatChip cat={txn.category}/></div>
              <div className="txn-col-type"><Badge type={txn.type}/></div>
              <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:13.5,fontWeight:700,color:txn.type==="income"?T.green:T.pink}}>
                {txn.type==="income"?"+":"−"}{fmt(txn.amount)}
              </div>
              {/* ✅ #7 Admin-only actions */}
              <div style={{display:"flex",gap:6}} className="txn-col-actions">
                {state.role==="admin"?(
                  <>
                    <button className="btn-edit" onClick={()=>setEditTxn(txn)}>Edit</button>
                    <button className="btn-danger" onClick={()=>dispatch({type:"DELETE_TXN",payload:txn.id})}>Del</button>
                  </>
                ):<span style={{color:T.muted,fontSize:11}}>—</span>}
              </div>
            </div>
            {/* Mobile card */}
            <div className="txn-mobile-card" style={{display:"none",flexDirection:"column",gap:8,padding:"14px 16px",borderBottom:i<filtered.length-1?"1px solid rgba(255,255,255,.03)":"none"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div>
                  <div style={{fontSize:13.5,color:T.text,fontWeight:600}}>{txn.desc}</div>
                  <div style={{fontSize:11,color:T.muted,marginTop:3,fontFamily:"'JetBrains Mono',monospace"}}>{fmtDate(txn.date)}</div>
                </div>
                <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:14,fontWeight:700,color:txn.type==="income"?T.green:T.pink,textAlign:"right"}}>
                  {txn.type==="income"?"+":"−"}{fmt(txn.amount)}
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <CatChip cat={txn.category}/>
                  <Badge type={txn.type}/>
                </div>
                {state.role==="admin"&&(
                  <div style={{display:"flex",gap:6}}>
                    <button className="btn-edit" onClick={()=>setEditTxn(txn)}>Edit</button>
                    <button className="btn-danger" onClick={()=>dispatch({type:"DELETE_TXN",payload:txn.id})}>Del</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showAdd&&<TxnModal onSave={t=>dispatch({type:"ADD_TXN",payload:t})} onClose={()=>setShowAdd(false)}/>}
      {editTxn&&<TxnModal initial={editTxn} onSave={t=>dispatch({type:"EDIT_TXN",payload:t})} onClose={()=>setEditTxn(null)}/>}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   ✅ #8  INSIGHTS TAB
══════════════════════════════════════════════════════════════ */
function InsightsTab(){
  const {state}=useApp();
  const summary  =useMemo(()=>computeSummary(state.transactions),[state.transactions]);
  const monthly  =useMemo(()=>computeMonthly(state.transactions),[state.transactions]);
  const catBreak =useMemo(()=>computeCatBreakdown(state.transactions),[state.transactions]);

  const savingsRate=summary.income>0?((summary.balance/summary.income)*100).toFixed(1):0;
  const [,feb,mar]=monthly;
  const expDiff=mar.expense-feb.expense;
  const avgSpend=Math.round(summary.expense/3);

  const kpis=[
    {title:"Top Spending Category", value:catBreak[0]?.name||"—",    sub:catBreak[0]?fmt(catBreak[0].value):"No data",        color:T.amber,  icon:"🏆", cls:"fu1"},
    {title:"Savings Rate",          value:`${savingsRate}%`,          sub:"of total income saved",                              color:T.green,  icon:"💹", cls:"fu2"},
    {title:"Mar vs Feb Expenses",   value:(expDiff>0?"+":"")+fmt(expDiff), sub:expDiff>0?"Spent more in March":"Saved more in March", color:expDiff>0?T.pink:T.green, icon:"📊", cls:"fu3"},
    {title:"Avg Monthly Spend",     value:fmt(avgSpend),              sub:"3-month average",                                   color:T.violet, icon:"📉", cls:"fu4"},
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:28}}>
      <div className="fu">
        <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,letterSpacing:-.8,color:T.text}}>Insights</h1>
        <p style={{fontSize:13,color:T.muted,marginTop:5}}>Patterns and observations from your data</p>
      </div>

      {/* KPI cards */}
      <div className="kpi-grid">
        {kpis.map(k=>(
          <div key={k.title} className={`card ${k.cls}`} style={{flex:"1 1 180px",padding:"22px 20px",position:"relative",overflow:"hidden",minWidth:0}}>
            <div style={{position:"absolute",top:-20,right:-10,fontSize:54,opacity:.06}}>{k.icon}</div>
            <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase",marginBottom:12}}>{k.title}</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:24,fontWeight:800,color:k.color,lineHeight:1}}>{k.value}</div>
            <div style={{fontSize:11.5,color:T.muted,marginTop:7}}>{k.sub}</div>
            <div style={{position:"absolute",bottom:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${k.color}66,transparent)`}}/>
          </div>
        ))}
      </div>

      {/* Expense breakdown with animated bars */}
      <div className="card fu3" style={{padding:"26px 28px"}}>
        <SectionTitle sub="Percentage of total spending per category">Expense Breakdown</SectionTitle>
        {catBreak.length===0?(
          <div style={{padding:"32px",textAlign:"center",color:T.muted}}>No expense data available</div>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:15}}>
            {catBreak.map((cat,i)=>{
              const pct=((cat.value/summary.expense)*100).toFixed(1);
              const color=PIE_COLORS[i%PIE_COLORS.length];
              return (
                <div key={cat.name}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7,flexWrap:"wrap",gap:4}}>
                    <span style={{fontSize:13,color:T.text,display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:15}}>{CAT_ICON[cat.name]||"•"}</span>{cat.name}
                    </span>
                    <span style={{fontFamily:"'JetBrains Mono',monospace",fontSize:12}}>
                      <span style={{color}}>{fmt(cat.value)}</span>
                      <span style={{color:T.muted}}> · {pct}%</span>
                    </span>
                  </div>
                  <div style={{height:5,background:"rgba(255,255,255,.05)",borderRadius:10,overflow:"hidden"}}>
                    <div style={{height:"100%",width:pct+"%",background:`linear-gradient(90deg,${color},${color}77)`,borderRadius:10,transition:"width .9s cubic-bezier(.34,1.56,.64,1)"}}/>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Monthly breakdown */}
      <div className="card fu4" style={{padding:"26px 28px"}}>
        <SectionTitle sub="Income, spending, and net savings each month">Monthly Breakdown</SectionTitle>
        <div className="monthly-grid">
          {monthly.map(m=>{
            const rate=m.income>0?((m.balance/m.income)*100).toFixed(0):0;
            return (
              <div key={m.month} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:16,padding:"20px 22px",position:"relative",overflow:"hidden",transition:"border-color .2s"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor=T.hi}
                onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
                <div style={{fontFamily:"'Syne',sans-serif",fontSize:22,fontWeight:800,color:T.text,marginBottom:16,letterSpacing:-.5}}>{m.month}</div>
                {[{l:"Income",v:m.income,c:T.green},{l:"Expense",v:m.expense,c:T.pink}].map(row=>(
                  <div key={row.l} style={{display:"flex",justifyContent:"space-between",marginBottom:9}}>
                    <span style={{fontSize:12,color:T.muted}}>{row.l}</span>
                    <span style={{fontSize:12,fontFamily:"'JetBrains Mono',monospace",color:row.c,fontWeight:600}}>{fmt(row.v)}</span>
                  </div>
                ))}
                <div style={{height:1,background:T.border,margin:"10px 0"}}/>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontSize:12,color:T.muted}}>Saved</span>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:14,fontFamily:"'JetBrains Mono',monospace",fontWeight:700,color:m.balance>0?T.cyan:T.pink}}>{fmt(m.balance)}</div>
                    <div style={{fontSize:10,color:T.muted,marginTop:2}}>{rate}% rate</div>
                  </div>
                </div>
                <div style={{position:"absolute",bottom:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${m.balance>0?T.cyan:T.pink}55,transparent)`}}/>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   ROOT APP
══════════════════════════════════════════════════════════════ */
function Dashboard(){
  const {state,dispatch}=useApp();
  const [sidebarOpen,setSidebarOpen]=useState(false);

  const exportCSV=useCallback(()=>{
    const rows=["Date,Description,Category,Type,Amount",...state.transactions.map(t=>`${t.date},${t.desc},${t.category},${t.type},${t.amount}`)].join("\n");
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([rows],{type:"text/csv"})); a.download="transactions.csv"; a.click();
  },[state.transactions]);

  return (
    <div style={{position:"relative",zIndex:1,display:"flex",flexDirection:"column",minHeight:"100vh"}}>
      {/* ── TOPBAR ── */}
      <header style={{height:62,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",borderBottom:`1px solid ${T.border}`,background:"rgba(4,6,15,.88)",backdropFilter:"blur(24px)",position:"sticky",top:0,zIndex:200,gap:12}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          {/* hamburger for mobile */}
          <button className="hamburger" onClick={()=>setSidebarOpen(o=>!o)} aria-label="Menu">☰</button>
          <div style={{width:36,height:36,borderRadius:11,background:`linear-gradient(135deg,${T.cyan},${T.violet})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,fontWeight:800,fontFamily:"'Syne',sans-serif",color:"#04060f",flexShrink:0}}>₹</div>
          <div style={{display:"flex",flexDirection:"column",lineHeight:1}}>
            <span style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,letterSpacing:-.5,color:T.text}}>FinanceIQ</span>
            <span style={{fontSize:9,color:T.muted,fontFamily:"'JetBrains Mono',monospace",letterSpacing:1.5}}>DASHBOARD</span>
          </div>
        </div>

        {/* Role badge visible on desktop */}
        <div style={{display:"flex",alignItems:"center",gap:10,flex:1,justifyContent:"center"}}>
          <div style={{padding:"4px 14px",borderRadius:20,background:state.role==="admin"?"rgba(99,210,255,.1)":"rgba(167,139,250,.1)",border:`1px solid ${state.role==="admin"?T.hi:"rgba(167,139,250,.3)"}`,fontSize:11,color:state.role==="admin"?T.cyan:T.violet,fontFamily:"'JetBrains Mono',monospace",letterSpacing:.5}}>
            {state.role==="admin"?"⚙ Admin Mode":"👁 Viewer Mode"}
          </div>
        </div>

        <div style={{display:"flex",alignItems:"center",gap:10}}>
          {/* Live indicator */}
          <div style={{display:"flex",alignItems:"center",gap:7,padding:"5px 12px",background:"rgba(52,211,153,.07)",border:"1px solid rgba(52,211,153,.18)",borderRadius:20}}>
            <div style={{position:"relative",width:8,height:8}}>
              <div style={{position:"absolute",inset:0,borderRadius:"50%",background:T.green,animation:"pulseRing 1.8s ease-out infinite"}}/>
              <div style={{position:"absolute",inset:0,borderRadius:"50%",background:T.green}}/>
            </div>
            <span style={{fontSize:11,color:T.green,fontFamily:"'JetBrains Mono',monospace",letterSpacing:.5}}>LIVE</span>
          </div>
          {state.role==="admin"&&(
            <button onClick={()=>dispatch({type:"SET_TAB",payload:"transactions"})} className="btn-primary" style={{fontSize:12}}>+ Add</button>
          )}
          <button onClick={exportCSV} className="btn-ghost" style={{fontSize:12}}>↓ CSV</button>
        </div>
      </header>

      <div style={{display:"flex",flex:1}}>
        <Sidebar open={sidebarOpen} onClose={()=>setSidebarOpen(false)}/>
        <main className="main-content">
          {state.activeTab==="overview"     && <OverviewTab/>}
          {state.activeTab==="transactions" && <TransactionsTab/>}
          {state.activeTab==="insights"     && <InsightsTab/>}
        </main>
      </div>
    </div>
  );
}

/* ── ENTRY POINT ── */
export default function FinanceDashboard(){
  return (
    <>
      <style>{CSS}</style>
      <MeshBg/>
      <AppProvider>
        <Dashboard/>
      </AppProvider>
    </>
  );
}
