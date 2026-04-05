import { useState, useMemo, useEffect, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

/* ─── DESIGN TOKENS ─────────────────────────────────────────────────────────── */
const T = {
  bg:       "#04060f",
  surface:  "rgba(255,255,255,0.03)",
  glass:    "rgba(255,255,255,0.05)",
  border:   "rgba(255,255,255,0.07)",
  borderHi: "rgba(99,210,255,0.25)",
  cyan:     "#63d2ff",
  violet:   "#a78bfa",
  green:    "#34d399",
  pink:     "#f472b6",
  amber:    "#fbbf24",
  text:     "#f1f5f9",
  muted:    "#64748b",
  dim:      "#1e293b",
};

const PIE_COLORS = [T.cyan, T.violet, T.pink, T.green, T.amber, "#fb923c", "#38bdf8", "#c084fc"];
const CAT_COLOR  = { Income:T.amber, Housing:T.cyan, Food:T.pink, Entertainment:T.green, Transport:T.violet, Health:"#fb923c", Education:"#38bdf8", Utilities:T.amber, Shopping:"#c084fc", Travel:T.green };
const CAT_ICONS  = { Income:"💰", Housing:"🏠", Food:"🍜", Entertainment:"🎬", Transport:"🚗", Health:"❤️", Education:"📚", Utilities:"⚡", Shopping:"🛍️", Travel:"✈️" };

/* ─── MOCK DATA ─────────────────────────────────────────────────────────────── */
const INITIAL_TRANSACTIONS = [
  { id:1,  date:"2025-01-03", desc:"Salary Deposit",       category:"Income",        amount:85000, type:"income"  },
  { id:2,  date:"2025-01-05", desc:"Rent Payment",         category:"Housing",       amount:22000, type:"expense" },
  { id:3,  date:"2025-01-07", desc:"Grocery Store",        category:"Food",          amount:3200,  type:"expense" },
  { id:4,  date:"2025-01-10", desc:"Netflix Subscription", category:"Entertainment", amount:499,   type:"expense" },
  { id:5,  date:"2025-01-12", desc:"Freelance Project",    category:"Income",        amount:18000, type:"income"  },
  { id:6,  date:"2025-01-15", desc:"Fuel & Transport",     category:"Transport",     amount:2800,  type:"expense" },
  { id:7,  date:"2025-01-18", desc:"Restaurant Dinner",    category:"Food",          amount:1850,  type:"expense" },
  { id:8,  date:"2025-01-20", desc:"Medical Checkup",      category:"Health",        amount:1200,  type:"expense" },
  { id:9,  date:"2025-01-22", desc:"Online Course",        category:"Education",     amount:2999,  type:"expense" },
  { id:10, date:"2025-01-25", desc:"Electricity Bill",     category:"Utilities",     amount:1800,  type:"expense" },
  { id:11, date:"2025-02-03", desc:"Salary Deposit",       category:"Income",        amount:85000, type:"income"  },
  { id:12, date:"2025-02-06", desc:"Rent Payment",         category:"Housing",       amount:22000, type:"expense" },
  { id:13, date:"2025-02-08", desc:"Grocery Store",        category:"Food",          amount:4100,  type:"expense" },
  { id:14, date:"2025-02-11", desc:"Spotify + Apps",       category:"Entertainment", amount:699,   type:"expense" },
  { id:15, date:"2025-02-14", desc:"Valentine Dinner",     category:"Food",          amount:3500,  type:"expense" },
  { id:16, date:"2025-02-17", desc:"Bonus Income",         category:"Income",        amount:12000, type:"income"  },
  { id:17, date:"2025-02-20", desc:"Mobile Recharge",      category:"Utilities",     amount:599,   type:"expense" },
  { id:18, date:"2025-02-23", desc:"Gym Membership",       category:"Health",        amount:1500,  type:"expense" },
  { id:19, date:"2025-02-25", desc:"Clothing Shopping",    category:"Shopping",      amount:5600,  type:"expense" },
  { id:20, date:"2025-03-03", desc:"Salary Deposit",       category:"Income",        amount:85000, type:"income"  },
  { id:21, date:"2025-03-05", desc:"Rent Payment",         category:"Housing",       amount:22000, type:"expense" },
  { id:22, date:"2025-03-07", desc:"Grocery Store",        category:"Food",          amount:3800,  type:"expense" },
  { id:23, date:"2025-03-10", desc:"Freelance Project",    category:"Income",        amount:24000, type:"income"  },
  { id:24, date:"2025-03-14", desc:"Weekend Trip",         category:"Travel",        amount:8500,  type:"expense" },
  { id:25, date:"2025-03-18", desc:"Fuel & Transport",     category:"Transport",     amount:2400,  type:"expense" },
  { id:26, date:"2025-03-22", desc:"Electronics",          category:"Shopping",      amount:12000, type:"expense" },
  { id:27, date:"2025-03-28", desc:"Internet Bill",        category:"Utilities",     amount:1299,  type:"expense" },
];

const CATEGORIES = ["All","Income","Housing","Food","Entertainment","Transport","Health","Education","Utilities","Shopping","Travel"];
const MONTHS     = ["Jan 2025","Feb 2025","Mar 2025"];
const MONTH_MAP  = { Jan:"01", Feb:"02", Mar:"03" };

/* ─── HELPERS ───────────────────────────────────────────────────────────────── */
const fmt     = n => "₹" + Number(n).toLocaleString("en-IN");
const fmtDate = d => new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });

function computeSummary(txns) {
  const income  = txns.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const expense = txns.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  return { income, expense, balance:income-expense };
}
function computeMonthlyTrend(txns) {
  return MONTHS.map(m=>{
    const [mon,yr]=m.split(" ");
    const slice=txns.filter(t=>t.date.startsWith(`${yr}-${MONTH_MAP[mon]}`));
    const income =slice.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
    const expense=slice.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
    return { month:mon, income, expense, balance:income-expense };
  });
}
function computeCategoryBreakdown(txns) {
  const map={};
  txns.filter(t=>t.type==="expense").forEach(t=>{ map[t.category]=(map[t.category]||0)+t.amount; });
  return Object.entries(map).sort((a,b)=>b[1]-a[1]).map(([name,value])=>({name,value}));
}

/* ─── INJECTED STYLES ───────────────────────────────────────────────────────── */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Inter:wght@300;400;500;600&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
  body{background:${T.bg};color:${T.text};font-family:'Inter',sans-serif;}
  ::-webkit-scrollbar{width:4px;height:4px;}
  ::-webkit-scrollbar-track{background:transparent;}
  ::-webkit-scrollbar-thumb{background:rgba(99,210,255,0.18);border-radius:4px;}
  input,select,button{font-family:'Inter',sans-serif;}
  input::placeholder{color:${T.muted};}
  input[type=date]::-webkit-calendar-picker-indicator{filter:invert(0.4);}
  option{background:#0a0f1e;}

  @keyframes fadeUp{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);}}
  @keyframes pulseRing{0%{transform:scale(1);opacity:.7;}100%{transform:scale(2.4);opacity:0;}}
  @keyframes orb1{0%,100%{transform:translate(0,0);}33%{transform:translate(70px,-50px);}66%{transform:translate(-40px,60px);}}
  @keyframes orb2{0%,100%{transform:translate(0,0);}33%{transform:translate(-60px,40px);}66%{transform:translate(50px,-70px);}}

  .fu{animation:fadeUp .45s ease both;}
  .fu1{animation:fadeUp .45s .06s ease both;}
  .fu2{animation:fadeUp .45s .12s ease both;}
  .fu3{animation:fadeUp .45s .18s ease both;}
  .fu4{animation:fadeUp .45s .24s ease both;}
  .fu5{animation:fadeUp .45s .30s ease both;}

  .card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:20px;backdrop-filter:blur(12px);transition:border-color .2s,box-shadow .2s,transform .2s;}
  .card:hover{border-color:rgba(99,210,255,0.16);box-shadow:0 0 36px rgba(99,210,255,0.05);transform:translateY(-1px);}
  .btn-ghost{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);color:${T.muted};border-radius:10px;padding:9px 16px;cursor:pointer;font-size:13px;transition:all .18s;white-space:nowrap;}
  .btn-ghost:hover{border-color:rgba(99,210,255,0.3);color:${T.cyan};background:rgba(99,210,255,0.07);}
  .btn-primary{background:linear-gradient(135deg,${T.cyan},${T.violet});border:none;color:#04060f;font-weight:700;font-family:'Syne',sans-serif;font-size:13px;border-radius:10px;padding:9px 20px;cursor:pointer;transition:opacity .18s,transform .18s;letter-spacing:.3px;white-space:nowrap;}
  .btn-primary:hover{opacity:.85;transform:translateY(-1px);}
  .btn-primary:disabled{opacity:.35;cursor:not-allowed;transform:none;}
  .nav-btn{display:flex;align-items:center;gap:11px;padding:11px 20px;border:none;background:transparent;cursor:pointer;font-size:13.5px;font-weight:500;border-left:2px solid transparent;transition:all .15s;text-align:left;width:100%;color:${T.muted};}
  .nav-btn:hover{background:rgba(255,255,255,0.025);color:${T.text};}
  .nav-btn.active{background:rgba(99,210,255,0.08);border-left-color:${T.cyan};color:${T.cyan};}
  .row-item{transition:background .12s;}
  .row-item:hover{background:rgba(255,255,255,0.025)!important;}
  .field{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:10px 14px;color:${T.text};font-size:13.5px;outline:none;transition:border-color .15s,box-shadow .15s;width:100%;}
  .field:focus{border-color:rgba(99,210,255,0.3);box-shadow:0 0 0 3px rgba(99,210,255,0.08);}
  .th-col{cursor:pointer;user-select:none;display:flex;align-items:center;gap:4px;transition:color .12s;font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${T.muted};}
  .th-col:hover{color:${T.cyan};}
`;

/* ─── SUB-COMPONENTS ────────────────────────────────────────────────────────── */

function MeshBg() {
  return (
    <div style={{position:"fixed",inset:0,zIndex:0,overflow:"hidden",pointerEvents:"none"}}>
      <div style={{position:"absolute",top:"-20%",left:"-10%",width:700,height:700,borderRadius:"50%",background:"radial-gradient(circle,rgba(99,210,255,.07) 0%,transparent 65%)",animation:"orb1 20s ease-in-out infinite"}}/>
      <div style={{position:"absolute",bottom:"-15%",right:"-5%",width:800,height:800,borderRadius:"50%",background:"radial-gradient(circle,rgba(167,139,250,.07) 0%,transparent 65%)",animation:"orb2 24s ease-in-out infinite"}}/>
      <div style={{position:"absolute",top:"45%",left:"50%",width:500,height:500,borderRadius:"50%",background:"radial-gradient(circle,rgba(52,211,153,.04) 0%,transparent 65%)",animation:"orb1 30s ease-in-out infinite reverse"}}/>
      <div style={{position:"absolute",inset:0,backgroundImage:"linear-gradient(rgba(255,255,255,.012) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.012) 1px,transparent 1px)",backgroundSize:"64px 64px"}}/>
    </div>
  );
}

function StatCard({ label, value, sub, color, icon, cls="" }) {
  return (
    <div className={`card ${cls}`} style={{flex:"1 1 190px",padding:"22px 24px",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:-25,right:-15,width:110,height:110,borderRadius:"50%",background:`radial-gradient(circle,${color}20 0%,transparent 70%)`,pointerEvents:"none"}}/>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
        <span style={{fontSize:10,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,textTransform:"uppercase",color:T.muted}}>{label}</span>
        <span style={{fontSize:20,opacity:.65}}>{icon}</span>
      </div>
      <div style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color,lineHeight:1,marginBottom:5}}>{value}</div>
      {sub&&<div style={{fontSize:11.5,color:T.muted,marginTop:4}}>{sub}</div>}
      <div style={{position:"absolute",bottom:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${color}77,transparent)`}}/>
    </div>
  );
}

const GlassTooltip = ({ active, payload, label }) => {
  if (!active||!payload?.length) return null;
  return (
    <div style={{background:"rgba(4,6,15,.95)",border:`1px solid ${T.borderHi}`,borderRadius:12,padding:"10px 16px",backdropFilter:"blur(20px)",fontFamily:"'JetBrains Mono',monospace",fontSize:12}}>
      <div style={{color:T.cyan,marginBottom:6,fontSize:10,letterSpacing:1,textTransform:"uppercase"}}>{label}</div>
      {payload.map(p=>(
        <div key={p.name} style={{color:p.color,marginBottom:3}}>{p.name}: <span style={{color:T.text,fontWeight:600}}>{fmt(p.value)}</span></div>
      ))}
    </div>
  );
};

function Badge({ type }) {
  const cfg = {income:{bg:"rgba(52,211,153,.13)",color:T.green},expense:{bg:"rgba(244,114,182,.13)",color:T.pink}};
  const c = cfg[type]||cfg.expense;
  return <span style={{background:c.bg,color:c.color,padding:"3px 10px",borderRadius:20,fontSize:11,fontFamily:"'JetBrains Mono',monospace",letterSpacing:.5}}>{type}</span>;
}

function CatChip({ cat }) {
  const color = CAT_COLOR[cat]||T.muted;
  return (
    <span style={{display:"inline-flex",alignItems:"center",gap:5,fontSize:12,color}}>
      <span style={{width:6,height:6,borderRadius:"50%",background:color,display:"inline-block",flexShrink:0}}/>
      {cat}
    </span>
  );
}

function SectionTitle({ children, sub }) {
  return (
    <div style={{marginBottom:20}}>
      <h2 style={{fontFamily:"'Syne',sans-serif",fontSize:16,fontWeight:700,color:T.text,letterSpacing:-.3}}>{children}</h2>
      {sub&&<p style={{fontSize:12,color:T.muted,marginTop:3}}>{sub}</p>}
    </div>
  );
}

function AddModal({ onSave, onClose }) {
  const [form, setForm] = useState({desc:"",category:"Food",amount:"",type:"expense",date:new Date().toISOString().split("T")[0]});
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const valid = form.desc.trim() && parseFloat(form.amount)>0;

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.8)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)"}} onClick={onClose}>
      <div className="card fu" style={{padding:"30px 28px",width:"min(92vw,420px)",borderColor:T.borderHi,boxShadow:`0 0 60px rgba(99,210,255,.12)`}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:26}}>
          <div>
            <div style={{fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:T.text}}>New Transaction</div>
            <div style={{fontSize:12,color:T.muted,marginTop:3}}>Admin access required</div>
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
              <button key={t} onClick={()=>set("type",t)} style={{padding:"10px",borderRadius:10,border:`1px solid ${form.type===t?(t==="income"?T.green:T.pink)+"88":T.border}`,background:form.type===t?(t==="income"?"rgba(52,211,153,.1)":"rgba(244,114,182,.1)"):"transparent",color:form.type===t?(t==="income"?T.green:T.pink):T.muted,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:13,transition:"all .15s"}}>
                {t==="income"?"↑ Income":"↓ Expense"}
              </button>
            ))}
          </div>
        </div>

        <div style={{display:"flex",gap:10}}>
          <button onClick={onClose} className="btn-ghost" style={{flex:1}}>Cancel</button>
          <button disabled={!valid} onClick={()=>{ if(!valid)return; onSave({...form,amount:parseFloat(form.amount),id:Date.now()}); onClose(); }} className="btn-primary" style={{flex:2}}>Save Transaction</button>
        </div>
      </div>
    </div>
  );
}

/* ─── MAIN APP ───────────────────────────────────────────────────────────────── */
export default function FinanceDashboard() {
  const [transactions, setTransactions] = useState(()=>{
    try{const s=localStorage.getItem("fiq_v3");return s?JSON.parse(s):INITIAL_TRANSACTIONS;}catch{return INITIAL_TRANSACTIONS;}
  });
  const [role,       setRole]       = useState("viewer");
  const [activeTab,  setActiveTab]  = useState("overview");
  const [search,     setSearch]     = useState("");
  const [filterCat,  setFilterCat]  = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [sortKey,    setSortKey]    = useState("date");
  const [sortDir,    setSortDir]    = useState("desc");
  const [showModal,  setShowModal]  = useState(false);

  useEffect(()=>{try{localStorage.setItem("fiq_v3",JSON.stringify(transactions));}catch{}},[transactions]);

  const summary           = useMemo(()=>computeSummary(transactions),[transactions]);
  const monthlyTrend      = useMemo(()=>computeMonthlyTrend(transactions),[transactions]);
  const categoryBreakdown = useMemo(()=>computeCategoryBreakdown(transactions),[transactions]);

  const filteredTxns = useMemo(()=>{
    let arr=[...transactions];
    if(filterCat!=="All")  arr=arr.filter(t=>t.category===filterCat);
    if(filterType!=="All") arr=arr.filter(t=>t.type===filterType);
    if(search) arr=arr.filter(t=>t.desc.toLowerCase().includes(search.toLowerCase())||t.category.toLowerCase().includes(search.toLowerCase()));
    arr.sort((a,b)=>{
      let va=a[sortKey],vb=b[sortKey];
      if(sortKey==="amount"){va=+va;vb=+vb;}
      if(va<vb) return sortDir==="asc"?-1:1;
      if(va>vb) return sortDir==="asc"?1:-1;
      return 0;
    });
    return arr;
  },[transactions,filterCat,filterType,search,sortKey,sortDir]);

  const insights = useMemo(()=>{
    const topCat=categoryBreakdown[0];
    const [,feb,mar]=monthlyTrend;
    const savingsRate=summary.income>0?((summary.balance/summary.income)*100).toFixed(1):0;
    const expenseDiff=mar.expense-feb.expense;
    return {topCat,savingsRate,expenseDiff};
  },[categoryBreakdown,monthlyTrend,summary]);

  const addTransaction    = useCallback(txn=>setTransactions(p=>[txn,...p]),[]);
  const deleteTransaction = useCallback(id=>setTransactions(p=>p.filter(t=>t.id!==id)),[]);
  const toggleSort        = key=>{ if(sortKey===key) setSortDir(d=>d==="asc"?"desc":"asc"); else{setSortKey(key);setSortDir("desc");} };
  const exportCSV         = ()=>{
    const rows=["Date,Description,Category,Type,Amount",...transactions.map(t=>`${t.date},${t.desc},${t.category},${t.type},${t.amount}`)].join("\n");
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([rows],{type:"text/csv"})); a.download="transactions.csv"; a.click();
  };

  const savePct = Math.min(100, parseFloat(insights.savingsRate)||0);
  const r=28, circ=2*Math.PI*r;

  const NAV=[{id:"overview",label:"Overview",icon:"◈"},{id:"transactions",label:"Transactions",icon:"≡"},{id:"insights",label:"Insights",icon:"◉"}];

  return (
    <>
      <style>{CSS}</style>
      <MeshBg/>

      <div style={{position:"relative",zIndex:1,display:"flex",flexDirection:"column",minHeight:"100vh"}}>

        {/* ── TOPBAR ── */}
        <header style={{height:62,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 28px",borderBottom:`1px solid ${T.border}`,background:"rgba(4,6,15,.85)",backdropFilter:"blur(24px)",position:"sticky",top:0,zIndex:200}}>
          <div style={{display:"flex",alignItems:"center",gap:13}}>
            <div style={{width:36,height:36,borderRadius:11,background:`linear-gradient(135deg,${T.cyan},${T.violet})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,fontWeight:800,fontFamily:"'Syne',sans-serif",color:"#04060f",flexShrink:0}}>₹</div>
            <div>
              <div style={{fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:800,letterSpacing:-.5,color:T.text,lineHeight:1}}>FinanceIQ</div>
              <div style={{fontSize:9,color:T.muted,fontFamily:"'JetBrains Mono',monospace",letterSpacing:1.5}}>DASHBOARD</div>
            </div>
          </div>

          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{display:"flex",alignItems:"center",gap:7,padding:"5px 13px",background:"rgba(52,211,153,.07)",border:"1px solid rgba(52,211,153,.18)",borderRadius:20}}>
              <div style={{position:"relative",width:8,height:8}}>
                <div style={{position:"absolute",inset:0,borderRadius:"50%",background:T.green,animation:"pulseRing 1.8s ease-out infinite"}}/>
                <div style={{position:"absolute",inset:0,borderRadius:"50%",background:T.green}}/>
              </div>
              <span style={{fontSize:11,color:T.green,fontFamily:"'JetBrains Mono',monospace",letterSpacing:.5}}>LIVE</span>
            </div>
            {role==="admin" && <button onClick={()=>setShowModal(true)} className="btn-primary">+ Add Transaction</button>}
            <button onClick={exportCSV} className="btn-ghost" style={{fontSize:12}}>↓ Export CSV</button>
          </div>
        </header>

        <div style={{display:"flex",flex:1}}>

          {/* ── SIDEBAR ── */}
          <aside style={{width:232,flexShrink:0,background:"rgba(4,6,15,.65)",backdropFilter:"blur(20px)",borderRight:`1px solid ${T.border}`,display:"flex",flexDirection:"column",position:"sticky",top:62,height:"calc(100vh - 62px)",overflowY:"auto"}}>

            <div style={{padding:"22px 0 12px"}}>
              <div style={{padding:"0 20px",marginBottom:10}}>
                <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase"}}>Navigation</div>
              </div>
              {NAV.map(n=>(
                <button key={n.id} onClick={()=>setActiveTab(n.id)} className={`nav-btn${activeTab===n.id?" active":""}`}>
                  <span style={{fontSize:15,opacity:.8}}>{n.icon}</span>
                  <span>{n.label}</span>
                </button>
              ))}
            </div>

            <div style={{height:1,background:T.border,margin:"4px 16px"}}/>

            {/* Mini stats */}
            <div style={{padding:"16px 16px 0"}}>
              <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase",marginBottom:13}}>Summary</div>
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
                <text x={33} y={37} textAnchor="middle" fill={T.text} fontSize={12} fontFamily="'Syne',sans-serif" fontWeight={700}>{insights.savingsRate}%</text>
              </svg>
              <div>
                <div style={{fontSize:13,fontFamily:"'Syne',sans-serif",fontWeight:700,color:T.text}}>Savings</div>
                <div style={{fontSize:11,color:T.muted,marginTop:2}}>of income</div>
              </div>
            </div>

            <div style={{flex:1}}/>

            {/* Role switcher */}
            <div style={{margin:"0 14px 18px",padding:"14px 16px",background:role==="admin"?"rgba(99,210,255,.06)":T.surface,borderRadius:14,border:`1px solid ${role==="admin"?T.borderHi:T.border}`,transition:"all .2s"}}>
              <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase",marginBottom:10}}>Access Role</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                {[{v:"viewer",l:"Viewer",icon:"👁",c:T.violet},{v:"admin",l:"Admin",icon:"⚙",c:T.cyan}].map(opt=>(
                  <button key={opt.v} onClick={()=>setRole(opt.v)} style={{padding:"8px 4px",borderRadius:9,border:`1px solid ${role===opt.v?opt.c+"66":T.border}`,background:role===opt.v?`${opt.c}11`:"transparent",color:role===opt.v?opt.c:T.muted,cursor:"pointer",fontSize:11.5,fontFamily:"'Syne',sans-serif",fontWeight:700,transition:"all .15s",letterSpacing:.3}}>
                    {opt.icon} {opt.l}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* ── MAIN ── */}
          <main style={{flex:1,padding:"36px 40px",overflowX:"hidden",minWidth:0}}>

            {/* ════ OVERVIEW ════ */}
            {activeTab==="overview" && (
              <div style={{display:"flex",flexDirection:"column",gap:28}}>

                <div className="fu">
                  <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,letterSpacing:-.8,color:T.text}}>Financial Overview</h1>
                  <p style={{fontSize:13,color:T.muted,marginTop:5}}>Q1 2025 · January through March</p>
                </div>

                <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
                  <StatCard label="Net Balance"   value={fmt(summary.balance)} sub="All time net"           color={T.cyan}   icon="◈" cls="fu1"/>
                  <StatCard label="Total Income"  value={fmt(summary.income)}  sub="All income entries"     color={T.green}  icon="↑" cls="fu2"/>
                  <StatCard label="Total Spent"   value={fmt(summary.expense)} sub="All expense entries"    color={T.pink}   icon="↓" cls="fu3"/>
                  <StatCard label="Transactions"  value={transactions.length}   sub="Recorded entries"      color={T.violet} icon="≡" cls="fu4"/>
                </div>

                {/* Charts 2-col */}
                <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:20,minWidth:0}}>
                  <div className="card fu2" style={{padding:"26px 22px 18px",minWidth:0}}>
                    <SectionTitle sub="Income, expenses and net balance per month">Balance Trend</SectionTitle>
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart data={monthlyTrend}>
                        <defs>
                          {[["cg",T.cyan],["gg",T.green],["pg",T.pink]].map(([id,c])=>(
                            <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor={c} stopOpacity={.22}/>
                              <stop offset="95%" stopColor={c} stopOpacity={0}/>
                            </linearGradient>
                          ))}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)"/>
                        <XAxis dataKey="month" tick={{fill:T.muted,fontSize:12,fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
                        <YAxis tick={{fill:T.muted,fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+(v/1000)+"k"}/>
                        <Tooltip content={<GlassTooltip/>}/>
                        <Area type="monotone" dataKey="income"  name="Income"  stroke={T.green} fill="url(#gg)" strokeWidth={2}/>
                        <Area type="monotone" dataKey="expense" name="Expense" stroke={T.pink}  fill="url(#pg)" strokeWidth={2}/>
                        <Area type="monotone" dataKey="balance" name="Balance" stroke={T.cyan}  fill="url(#cg)" strokeWidth={2.5}/>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="card fu3" style={{padding:"26px 20px 18px"}}>
                    <SectionTitle sub="Category spending share">Spending Mix</SectionTitle>
                    <ResponsiveContainer width="100%" height={190}>
                      <PieChart>
                        <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={52} outerRadius={76} dataKey="value" paddingAngle={3}>
                          {categoryBreakdown.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} stroke="none"/>)}
                        </Pie>
                        <Tooltip formatter={v=>fmt(v)} contentStyle={{background:"rgba(4,6,15,.95)",border:`1px solid ${T.borderHi}`,borderRadius:10,fontSize:12,fontFamily:"'JetBrains Mono',monospace"}}/>
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{display:"flex",flexWrap:"wrap",gap:"5px 10px",marginTop:6}}>
                      {categoryBreakdown.slice(0,6).map((c,i)=>(
                        <div key={c.name} style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:T.muted}}>
                          <div style={{width:7,height:7,borderRadius:2,background:PIE_COLORS[i%PIE_COLORS.length],flexShrink:0}}/>
                          {c.name}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bar chart full-width */}
                <div className="card fu4" style={{padding:"26px 22px 18px"}}>
                  <SectionTitle sub="Month-by-month income vs spending">Monthly Comparison</SectionTitle>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={monthlyTrend} barCategoryGap="35%">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)"/>
                      <XAxis dataKey="month" tick={{fill:T.muted,fontSize:12}} axisLine={false} tickLine={false}/>
                      <YAxis tick={{fill:T.muted,fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>"₹"+(v/1000)+"k"}/>
                      <Tooltip content={<GlassTooltip/>}/>
                      <Bar dataKey="income"  name="Income"  fill={T.green} radius={[6,6,0,0]}/>
                      <Bar dataKey="expense" name="Expense" fill={T.pink}  radius={[6,6,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

              </div>
            )}

            {/* ════ TRANSACTIONS ════ */}
            {activeTab==="transactions" && (
              <div style={{display:"flex",flexDirection:"column",gap:22}}>
                <div className="fu">
                  <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,letterSpacing:-.8,color:T.text}}>Transactions</h1>
                  <p style={{fontSize:13,color:T.muted,marginTop:5}}>All recorded financial activity</p>
                </div>

                <div className="fu1" style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
                  <div style={{position:"relative",flex:"2 1 200px"}}>
                    <span style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",color:T.muted,fontSize:14,pointerEvents:"none"}}>⌕</span>
                    <input placeholder="Search transactions…" value={search} onChange={e=>setSearch(e.target.value)} className="field" style={{paddingLeft:36}}/>
                  </div>
                  <select value={filterCat}  onChange={e=>setFilterCat(e.target.value)}  className="field" style={{flex:"1 1 130px",cursor:"pointer",appearance:"none"}}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
                  <select value={filterType} onChange={e=>setFilterType(e.target.value)} className="field" style={{flex:"0 1 115px",cursor:"pointer",appearance:"none"}}>{["All","income","expense"].map(t=><option key={t}>{t}</option>)}</select>
                  {role==="admin" && <button onClick={()=>setShowModal(true)} className="btn-primary">+ Add</button>}
                </div>

                <div className="fu1" style={{fontSize:11,color:T.muted,fontFamily:"'JetBrains Mono',monospace",letterSpacing:.5}}>
                  {filteredTxns.length} of {transactions.length} transactions
                </div>

                <div className="card fu2" style={{overflow:"hidden"}}>
                  {/* Table header */}
                  <div style={{display:"grid",gridTemplateColumns:"110px 1fr 130px 100px 130px 46px",gap:8,padding:"13px 22px",borderBottom:`1px solid ${T.border}`}}>
                    {[["date","Date"],["desc","Description"],["category","Category"],["type","Type"],["amount","Amount"]].map(([k,l])=>(
                      <div key={k} className="th-col" onClick={()=>toggleSort(k)}>
                        {l} {sortKey===k?(sortDir==="asc"?"↑":"↓"):<span style={{opacity:.25}}>↕</span>}
                      </div>
                    ))}
                    <div/>
                  </div>

                  {filteredTxns.length===0 ? (
                    <div style={{padding:"72px 24px",textAlign:"center"}}>
                      <div style={{fontSize:40,opacity:.2,marginBottom:12}}>◎</div>
                      <div style={{color:T.muted,fontSize:14}}>No transactions match your filters</div>
                      <div style={{color:T.muted,fontSize:12,marginTop:6}}>Try adjusting your search or filters</div>
                    </div>
                  ) : filteredTxns.map((txn,i)=>(
                    <div key={txn.id} className="row-item" style={{display:"grid",gridTemplateColumns:"110px 1fr 130px 100px 130px 46px",gap:8,padding:"13px 22px",borderBottom:i<filteredTxns.length-1?`1px solid rgba(255,255,255,.03)`:"none",alignItems:"center"}}>
                      <div style={{fontSize:11,color:T.muted,fontFamily:"'JetBrains Mono',monospace"}}>{fmtDate(txn.date)}</div>
                      <div style={{fontSize:13.5,color:T.text,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{txn.desc}</div>
                      <div><CatChip cat={txn.category}/></div>
                      <div><Badge type={txn.type}/></div>
                      <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:13.5,fontWeight:700,color:txn.type==="income"?T.green:T.pink}}>
                        {txn.type==="income"?"+":"−"}{fmt(txn.amount)}
                      </div>
                      <div style={{display:"flex",justifyContent:"center"}}>
                        {role==="admin" && (
                          <button onClick={()=>deleteTransaction(txn.id)} style={{width:28,height:28,borderRadius:7,border:"1px solid rgba(244,114,182,.22)",background:"transparent",color:T.pink,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s",flexShrink:0}}
                            onMouseEnter={e=>e.currentTarget.style.background="rgba(244,114,182,.12)"}
                            onMouseLeave={e=>e.currentTarget.style.background="transparent"}>✕</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ════ INSIGHTS ════ */}
            {activeTab==="insights" && (
              <div style={{display:"flex",flexDirection:"column",gap:28}}>
                <div className="fu">
                  <h1 style={{fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,letterSpacing:-.8,color:T.text}}>Insights</h1>
                  <p style={{fontSize:13,color:T.muted,marginTop:5}}>Patterns and observations from your data</p>
                </div>

                {/* KPI cards */}
                <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
                  {[
                    {title:"Top Category",     value:insights.topCat?.name||"—",  sub:insights.topCat?fmt(insights.topCat.value):"No data",       color:T.amber,  icon:"🏆",cls:"fu1"},
                    {title:"Savings Rate",     value:`${insights.savingsRate}%`,  sub:"of total income saved",                                     color:T.green,  icon:"💹",cls:"fu2"},
                    {title:"Mar vs Feb",       value:(insights.expenseDiff>0?"+":"")+fmt(insights.expenseDiff), sub:insights.expenseDiff>0?"More spent in March":"Saved more in March", color:insights.expenseDiff>0?T.pink:T.green, icon:"📊",cls:"fu3"},
                    {title:"Avg Monthly Spend",value:fmt(Math.round(summary.expense/3)), sub:"3-month average",                                    color:T.violet, icon:"📉",cls:"fu4"},
                  ].map(k=>(
                    <div key={k.title} className={`card ${k.cls}`} style={{flex:"1 1 180px",padding:"22px 20px",position:"relative",overflow:"hidden"}}>
                      <div style={{position:"absolute",top:-20,right:-10,fontSize:54,opacity:.06}}>{k.icon}</div>
                      <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",letterSpacing:2,color:T.muted,textTransform:"uppercase",marginBottom:12}}>{k.title}</div>
                      <div style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:800,color:k.color,lineHeight:1}}>{k.value}</div>
                      <div style={{fontSize:11.5,color:T.muted,marginTop:7}}>{k.sub}</div>
                      <div style={{position:"absolute",bottom:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${k.color}66,transparent)`}}/>
                    </div>
                  ))}
                </div>

                {/* Breakdown bars */}
                <div className="card fu3" style={{padding:"26px 28px"}}>
                  <SectionTitle sub="Percentage of total spending per category">Expense Breakdown</SectionTitle>
                  <div style={{display:"flex",flexDirection:"column",gap:15}}>
                    {categoryBreakdown.map((cat,i)=>{
                      const pct=((cat.value/summary.expense)*100).toFixed(1);
                      const color=PIE_COLORS[i%PIE_COLORS.length];
                      return (
                        <div key={cat.name}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
                            <span style={{fontSize:13,color:T.text,display:"flex",alignItems:"center",gap:8}}>
                              <span style={{fontSize:15}}>{CAT_ICONS[cat.name]||"•"}</span>{cat.name}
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
                </div>

                {/* Monthly breakdown */}
                <div className="card fu4" style={{padding:"26px 28px"}}>
                  <SectionTitle sub="Income, spending, and savings each month">Monthly Breakdown</SectionTitle>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
                    {monthlyTrend.map(m=>{
                      const rate=m.income>0?((m.balance/m.income)*100).toFixed(0):0;
                      return (
                        <div key={m.month} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:16,padding:"20px 22px",position:"relative",overflow:"hidden",transition:"border-color .2s"}}
                          onMouseEnter={e=>e.currentTarget.style.borderColor=T.borderHi}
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
            )}

          </main>
        </div>
      </div>

      {showModal && <AddModal onSave={addTransaction} onClose={()=>setShowModal(false)}/>}
    </>
  );
}