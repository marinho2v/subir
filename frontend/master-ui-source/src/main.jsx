import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { Activity, AlertTriangle, Bell, Building2, CircleHelp, DoorOpen, Gauge, Globe2, LayoutDashboard, LockKeyhole, LogIn, Menu, Search, Shield, Users, Wallet, MessageSquareText, Bug, RefreshCw } from "lucide-react";
import { api, clearAccessToken, companyImpersonationUrl, hasAccessToken, isMasterUser, setAccessToken } from "./api.js";
import { getErrors, installGlobalDiagnostics, reportError, subscribeErrors, clearErrors } from "./monitor.js";
import "./style.css";

const AuthContext = createContext(null);
const ToastContext = createContext(() => {});
const useAuth = () => useContext(AuthContext);

class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { reportError(error, "render"); }
  render() {
    if (this.state.failed) return <main className="login-page"><section className="login-card"><div className="notice danger"><AlertTriangle/><span>A interface encontrou um erro. O diagnóstico foi registrado apenas nesta aba.</span></div><button className="secondary" onClick={()=>this.setState({failed:false})}>Tentar novamente</button></section></main>;
    return this.props.children;
  }
}

function ToastHost({ children }) {
  const [toast, setToast] = useState(null);
  const notify = (text, kind = "info") => { setToast({ text, kind }); window.setTimeout(() => setToast(null), 4500); };
  return <ToastContext.Provider value={notify}>{children}{toast && <div role="status" className={`toast ${toast.kind}`}>{toast.text}</div>}</ToastContext.Provider>;
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !hasAccessToken());
  const navigate = useNavigate();
  useEffect(() => {
    const expire = () => { clearAccessToken(); setUser(null); navigate("/login", { replace: true, state: { expired: true } }); };
    window.addEventListener("replymesh:session-expired", expire);
    let mounted = true;
    if (hasAccessToken()) {
      api.me()
        .then((result) => {
          const currentUser = result?.user;
          if (mounted && isMasterUser(currentUser)) setUser(currentUser);
          else if (mounted) clearAccessToken();
        })
        .catch(() => { if (mounted) clearAccessToken(); })
        .finally(() => { if (mounted) setReady(true); });
    }
    return () => { mounted = false; window.removeEventListener("replymesh:session-expired", expire); };
  }, [navigate]);
  const signIn = async (email, password) => {
    const result = await api.login(email, password);
    if (!result?.success || !result?.token || !isMasterUser(result.user)) {
      clearAccessToken();
      throw new Error(result?.success ? "Esta conta não possui acesso Master." : result?.error || "E-mail ou senha inválidos.");
    }
    setAccessToken(result.token);
    setUser(result.user);
    return result.user;
  };
  const signOut = async () => {
    try { if (hasAccessToken()) await api.logout(); } catch { /* sessão sempre é descartada no cliente */ }
    clearAccessToken(); setUser(null); navigate("/login", { replace: true });
  };
  const value = useMemo(() => ({ user, ready, signIn, signOut }), [user, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function RequireAuth() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!isMasterUser(user)) return <Forbidden />;
  return <Outlet />;
}

function Login() {
  const { signIn } = useAuth(); const notify = useContext(ToastContext); const nav = useNavigate(); const loc = useLocation();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const submit = async (event) => { event.preventDefault(); setBusy(true); setError(""); try { await signIn(email.trim(), password); nav(loc.state?.from || "/dashboard", { replace: true }); } catch (e) { setError(e.message); notify(e.message, "error"); } finally { setBusy(false); } };
  return <main className="login-page"><form className="login-card" onSubmit={submit}>
    <div className="login-brand"><div className="login-logo"><img src={`${import.meta.env.BASE_URL}mark.png`} alt="" /></div><div><b>Replymesh</b><small>Painel Master</small></div></div>
    {loc.state?.expired && <div className="notice warn">Sua sessão expirou. Entre novamente.</div>}
    {error && <div role="alert" className="notice danger">{error}</div>}
    <label>E-mail<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
    <label>Senha<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
    <button className="primary full" disabled={busy}>{busy ? "Validando…" : "Entrar"}</button>
  </form></main>;
}

const navItems = [
  ["/dashboard", "Visão Geral", LayoutDashboard], ["/store-performance", "Desempenho", Gauge],
  ["/companies", "Empresas", Building2], ["/subscriptions", "Assinaturas", Wallet],
  ["/operations", "WhatsApp / Operações", Activity], ["/domains", "Domínios", Globe2],
  ["/finance", "Financeiro ReplyMesh", Wallet], ["/users", "Usuários Master", Users],
  ["/audit", "Logs", Shield], ["/roles", "Funções e permissões", Shield],
  ["/invites", "Convites", Users], ["/support", "Suporte", MessageSquareText],
  ["/alerts", "Alertas do sistema", AlertTriangle], ["/notifications", "Notificações", MessageSquareText],
  ["/diagnostics", "Diagnósticos", Bug],
];

const navSections = [
  ["PRINCIPAL", navItems.filter(([path]) => ["/dashboard", "/store-performance"].includes(path))],
  ["GESTÃO", navItems.filter(([path]) => ["/companies", "/subscriptions", "/operations", "/domains", "/finance"].includes(path))],
  ["ADMINISTRAÇÃO", navItems.filter(([path]) => ["/users", "/roles", "/invites", "/audit"].includes(path))],
  ["SUPORTE", navItems.filter(([path]) => ["/support", "/alerts", "/notifications", "/diagnostics"].includes(path))],
];
const isNavActive = (path, currentPath) => currentPath === path || (path === "/companies" && currentPath.startsWith("/companies/"));

function Shell() {
  const { user, signOut } = useAuth(); const [mobileOpen, setMobileOpen] = useState(false); const [search, setSearch] = useState(""); const loc = useLocation(); const nav = useNavigate();
  const submitSearch = (event) => {
    event.preventDefault();
    const value = search.trim().toLowerCase();
    if (!value) return;
    const target = value.includes("empresa") ? "/companies"
      : value.includes("usu") || value.includes("equipe") ? "/users"
        : value.includes("finance") || value.includes("cobran") ? "/finance"
          : value.includes("dom") ? "/domains"
            : value.includes("log") || value.includes("auditoria") ? "/audit"
              : value.includes("suporte") || value.includes("ticket") ? "/support"
                : "/dashboard";
    setSearch("");
    nav(target);
  };
  return <div className="app-shell">
    {mobileOpen && <button className="scrim" aria-label="Fechar menu" onClick={()=>setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <Link to="/dashboard" className="brand-lock"><span className="brand-mark"><img src={`${import.meta.env.BASE_URL}mark.png`} alt="" /></span><div><b>REPLYMESH</b><small>MASTER</small></div></Link>
      <nav className="sidebar-nav">{navSections.map(([section, items])=><div className="nav-group" key={section}><div className="nav-caption">{section}</div>{items.map(([path,label,Icon])=><Link onClick={()=>setMobileOpen(false)} key={path} className={isNavActive(path,loc.pathname) ? "active" : ""} to={path}><Icon size={17}/><span>{label}</span></Link>)}</div>)}</nav>
      <div className="side-footer"><div className="avatar">{(user?.name||"M").slice(0,1).toUpperCase()}</div><div className="user-meta"><b>{user?.name || "Master"}</b><small>{user?.email}</small></div><button title="Sair" className="icon-button" onClick={signOut}><DoorOpen size={17}/></button></div>
    </aside>
    <section className="main-column"><header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMobileOpen(true)} aria-label="Abrir menu"><Menu/></button><div className="crumb">{navItems.find(([path])=>path===loc.pathname)?.[1] || (loc.pathname.startsWith("/companies/")?"Empresa":"ReplyMesh Master")}</div><form className="master-search" onSubmit={submitSearch}><Search size={16}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Buscar empresas, domínios, usuários..." aria-label="Buscar no Master"/><kbd>Ctrl K</kbd></form><div className="top-right"><button className="top-icon" type="button" aria-label="Alternar tema"><span className="theme-dot"/></button><button className="top-icon" type="button" aria-label="Notificações"><Bell size={18}/></button><span className="avatar mini">{(user?.name||"M").slice(0,1).toUpperCase()}</span><div className="top-user"><b>{user?.name||"Master"}</b><small>{user?.email||""}</small></div></div></header><main className="content"><Outlet/></main><footer className="app-footer">ReplyMesh Master · local · versão {__APP_VERSION__} <span>Conexão local protegida</span></footer></section>
  </div>;
}

function Loading() { return <div className="loading"><span className="spinner"/>Carregando dados locais…</div>; }
function Forbidden() { return <div className="empty-state"><LockKeyhole/><h2>Acesso não autorizado</h2><p>Esta conta não tem permissão para acessar o Master.</p></div>; }
function NotFound() { return <div className="empty-state"><CircleHelp/><h2>Página não encontrada</h2><p>O endereço não corresponde a uma rota do ReplyMesh Master.</p><Link className="secondary" to="/dashboard">Voltar ao painel</Link></div>; }
function ErrorState({ error, retry }) { return <div role="alert" className="notice danger"><b>Não foi possível carregar.</b><span>{error?.message || "Erro desconhecido"}</span>{error?.status===403&&<small>O usuário autenticado não tem permissão para este recurso.</small>}<button className="secondary" onClick={retry}><RefreshCw size={15}/> Tentar novamente</button></div>; }
function PageTitle({ title, subtitle, actions }) { return <div className="page-title"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{actions}</div>; }
function useLoad(loader, deps=[]) { const [state,setState]=useState({data:null,error:null,loading:true}); const [nonce,setNonce]=useState(0); useEffect(()=>{let live=true;setState({data:null,error:null,loading:true});loader().then(data=>live&&setState({data,error:null,loading:false})).catch(error=>{if(live){reportError(error,"api");setState({data:null,error,loading:false});}});return()=>{live=false;};},[nonce,...deps]); return {...state,retry:()=>setNonce(n=>n+1)}; }

function RevenueSparkline({series}) {
  const values=series.map(point=>Number(point?.value)||0);
  const max=Math.max(1,...values), min=Math.min(0,...values), range=Math.max(1,max-min);
  const width=760, height=230, left=36, right=14, top=16, bottom=30;
  const points=values.map((value,index)=>{const x=left+(index*Math.max(1,width-left-right))/Math.max(1,values.length-1);const y=top+(max-value)/range*(height-top-bottom);return [x,y];});
  const line=points.map(([x,y],index)=>`${index?"L":"M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area=`${line} L ${points.at(-1)?.[0]||right},${height-bottom} L ${points[0]?.[0]||left},${height-bottom} Z`;
  return <div className="line-chart" role="img" aria-label="Receita registrada por período"><svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none"><defs><linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#18181b" stopOpacity=".16"/><stop offset="1" stopColor="#18181b" stopOpacity="0"/></linearGradient></defs>{[0,1,2,3].map(grid=><line key={grid} x1={left} x2={width-right} y1={top+grid*52} y2={top+grid*52} className="chart-grid"/>)}<path d={area} className="chart-area"/><path d={line} className="chart-line"/>{points.map(([x,y],index)=><circle key={index} cx={x} cy={y} r="3" className="chart-point"/> )}</svg><div className="chart-labels">{series.map((point,index)=><small key={`${point.label||index}-${index}`}>{point.label||index+1}</small>)}</div></div>;
}

function Dashboard() {
  const {data,error,loading,retry}=useLoad(()=>api.dashboard());
  if(loading)return <Loading/>; if(error)return <ErrorState error={error} retry={retry}/>;
  const overview=data?.overview||{};
  const metric=(...keys)=>{for(const key of keys){const value=overview[key];if(value!=null)return typeof value==="object"?value:{value};}return {};};
  const scalar=(...keys)=>metric(...keys).value;
  const variation=(...keys)=>Number(metric(...keys).variation_percent||0);
  const delta=(...keys)=>{const value=variation(...keys);return value?`${value>0?"↑":"↓"} ${Math.abs(value)}% no período`:"sem variação";};
  const companies=Array.isArray(data?.recent_companies)?data.recent_companies:[];
  const activities=Array.isArray(data?.recent_activities)?data.recent_activities:[];
  const alerts=Array.isArray(data?.alerts)?data.alerts:[];
  const revenueSeries=Array.isArray(data?.charts?.revenue)?data.charts.revenue:[];
  const whatsapp=Array.isArray(data?.charts?.whatsapp_status)?data.charts.whatsapp_status:[];
  const maxRevenue=Math.max(1,...revenueSeries.map(point=>Number(point?.value)||0));
  const totalWhatsapp=whatsapp.reduce((sum,point)=>sum+(Number(point?.value)||0),0);
  const cards=[
    ["Empresas ativas",metric("companies_active","active_companies"),Building2,delta("companies_active","active_companies")],
    ["Receita mensal",metric("processed_revenue_cents","mrr_cents"),Wallet,delta("processed_revenue_cents","mrr_cents"),true],
    ["Instâncias WhatsApp",metric("whatsapp_total","whatsapp_instances"),MessageSquareText,`${scalar("whatsapp_connected")??"—"} conectadas`],
    ["Pedidos hoje",metric("orders_today","orders_total","total_orders"),Activity,delta("orders_today","orders_total")],
    ["Usuários totais",metric("users_total","master_users"),Users,`${scalar("store_users")??"—"} nas lojas`],
    ["Empresas fundadoras",metric("founder_companies"),Gauge,`${scalar("founder_remaining")??"—"} vagas restantes`],
  ];
  return <>
    <PageTitle title="Visão geral" subtitle="Painel administrativo da ReplyMesh" actions={<div className="title-actions"><span className="data-source"><i/> Dados ao vivo · ambiente local</span><Link className="primary compact" to="/companies/new">＋ Nova empresa</Link></div>}/>
    <div className="stats-grid dashboard-stats">{cards.map(([label,metricData,Icon,foot,money])=><article className="stat-card" key={label}><div className="stat-icon"><Icon size={19}/></div><span>{label}</span><strong>{money&&metricData.value!=null?moneyFromCents(metricData.value):metricData.value ?? "—"}</strong><small className={`metric-change ${String(foot).includes("↓")?"negative":"positive"}`}>{foot}</small></article>)}</div>
    <div className="grid-two dashboard-top-grid">
      <section className="panel dashboard-chart"><div className="panel-heading"><h2>Receita</h2><span className="muted small">Últimos dados registrados</span></div>{revenueSeries.length?<RevenueSparkline series={revenueSeries}/>:<div className="muted-pad">A API ainda não retornou uma série de receita.</div>}</section>
      <section className="panel"><div className="panel-heading"><h2>Empresas recentes</h2><Link className="secondary compact" to="/companies">Ver todas</Link></div><DataList items={companies} labelKeys={["name","slug"]}/></section>
    </div>
    <div className="grid-two dashboard-middle-grid">
      <section className="panel"><div className="panel-heading"><h2>Atividades recentes</h2><Link className="secondary compact" to="/audit">Ver todas</Link></div><DataList items={activities} labelKeys={["action","description","event"]}/></section>
      <section className="panel"><div className="panel-heading"><h2>Status do WhatsApp</h2><Link className="secondary compact" to="/operations">Operações</Link></div>{whatsapp.length?<><div className="dashboard-total"><strong>{totalWhatsapp}</strong><span>instâncias registradas</span></div><div className="status-list">{whatsapp.map((item,index)=><div className="status-row" key={`${item.label||index}-${index}`}><span className="status-dot"/><span>{item.label||"Estado"}</span><b>{item.value||0}</b></div>)}</div></>:<div className="muted-pad">O estado das instâncias é administrado pela API atual.</div>}</section>
    </div>
    <section className="panel dashboard-companies"><div className="panel-heading"><h2>Empresas</h2><Link className="secondary compact" to="/companies">Gerenciar empresas</Link></div><div className="table-scroll"><table><thead><tr><th>Empresa</th><th>Status</th><th>Pedidos hoje</th><th>Receita no mês</th><th/></tr></thead><tbody>{companies.map(company=><tr key={company.id}><td><div className="company-cell"><CompanyLogo company={company}/><span><b>{company.name||"—"}</b><small className="mono">{company.slug||"—"}</small></span></div></td><td><span className={`badge ${company.status||"unknown"}`}>{statusLabel(company.status)}</span></td><td>{company.orders_today??"—"}</td><td>{company.revenue_month_cents==null?"—":moneyFromCents(company.revenue_month_cents)}</td><td><Link className="secondary compact" to={`/companies/${company.id}`}>Ver</Link></td></tr>)}</tbody></table></div>{!companies.length&&<div className="muted-pad">Nenhuma empresa recente foi retornada.</div>}</section>
    <div className="grid-two dashboard-bottom-grid"><section className="panel"><div className="panel-heading"><h2>Alertas do sistema</h2><Link className="secondary compact" to="/alerts">Ver alertas</Link></div>{alerts.length?<DataList items={alerts} labelKeys={["title","message","kind"]}/>:<div className="muted-pad">Nenhum alerta importante agora.</div>}</section><section className="panel dashboard-strip"><span>Total empresas <b>{scalar("companies_total","total_companies")??"—"}</b></span><span>Em teste <b>{scalar("companies_trial")??"—"}</b></span><span>Inativas <b>{scalar("companies_inactive")??"—"}</b></span><span>Tickets abertos <b>{scalar("tickets_open")??"—"}</b></span></section></div>
    <div className="notice info"><Gauge size={18}/><div><b>Leitura dos dados atuais</b><p>Período: {data?.period?.key || data?.period || "padrão"}. Apenas os valores entregues pela API Rails são exibidos; nenhum módulo comercial ou IA é reintroduzido.</p></div></div>
  </>;
}

const SALES_PERIODS = [["today","Hoje"],["7d","Últimos 7 dias"],["30d","Últimos 30 dias"],["current_month","Mês atual"],["previous_month","Mês anterior"]];
function StorePerformance() {
  const [period,setPeriod]=useState("30d");
  const {data,error,loading,retry}=useLoad(()=>api.dashboard(period),[period]);
  if(loading)return <Loading/>;
  if(error)return <><PageTitle title="Desempenho das lojas"/><ErrorState error={error} retry={retry}/></>;
  const overview=data?.overview||{};
  const metric=(...keys)=>{for(const key of keys){const value=overview[key];if(value!=null)return typeof value==="object"?value:{value};}return {};};
  const scalar=(...keys)=>metric(...keys).value;
  const revenue=scalar("processed_revenue_cents");
  const series=data?.charts?.revenue||[];
  const orderSeries=data?.charts?.orders||[];
  const orderCount=orderSeries.reduce((sum,point)=>sum+(Number(point?.value)||0),0);
  const max=Math.max(1,...series.map(point=>Number(point?.value)||0));
  const periodDays=Math.max(1,series.length);
  const completedOrders=metric("completed_orders","processed_orders_count","eligible_orders_count");
  const ticketAverage=metric("average_ticket_cents","processed_average_ticket_cents","eligible_average_ticket_cents");
  const dailyAverage=revenue==null?null:Math.round(Number(revenue||0)/periodDays);
  const companies=Array.isArray(data?.recent_companies)?data.recent_companies:[];
  return <><PageTitle title="Vendas das lojas" subtitle="Consolidado do dashboard Master, com o recorte selecionado aplicado à série." actions={<div className="title-actions"><label className="period-select">Período<select value={period} onChange={event=>setPeriod(event.target.value)}>{SALES_PERIODS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><Link className="secondary compact" to="/companies">Abrir empresas</Link></div>}/>
    <div className="notice info"><Gauge size={18}/><span>Venda considerada: pedido com status diferente de cancelado. O valor é bruto do pedido conforme o contrato atual; não representa caixa recebido, estorno liquidado ou conciliação financeira.</span></div>
    <div className="stats-grid"><Stat label="Total vendido pelas lojas" value={moneyFromCents(revenue)}/><Stat label="Pedidos criados no período" value={orderCount}/><Stat label="Pedidos concluídos" value={completedOrders.value==null?"Indisponível":completedOrders.value}/><Stat label="Ticket médio" value={ticketAverage.value==null?"Indisponível":moneyFromCents(ticketAverage.value)}/><Stat label="Média diária vendida" value={dailyAverage==null?"Indisponível":moneyFromCents(dailyAverage)}/><Stat label="Empresas ativas" value={scalar("companies_active")??"—"}/></div>
    <section className="panel"><h2>Vendas registradas por dia</h2>{series.length?<div className="sales-chart" role="img" aria-label="Série diária de valores de pedidos não cancelados">{series.map((point,index)=><div className="sales-chart-column" key={`${point.label}-${index}`} title={`${point.label}: ${moneyFromCents(point.value)}`}><span className="sales-bar" style={{height:`${Math.max(2,((Number(point.value)||0)/max)*100)}%`}}/><small>{point.label}</small></div>)}</div>:<div className="muted-pad">A API não retornou série para este período.</div>}</section>
    <section className="panel"><h2>Visão por loja</h2><p className="muted small">A resposta atual traz no máximo oito empresas recentes e os campos fixos “pedidos hoje” e “valor não cancelado no mês”. Eles não são substituídos por números do período selecionado.</p>{companies.length?<div className="table-scroll"><table><thead><tr><th>Empresa</th><th>Status</th><th>Pedidos hoje</th><th>Valor não cancelado no mês</th><th/></tr></thead><tbody>{companies.map(company=><tr key={company.id}><td><div className="company-cell"><CompanyLogo company={company}/><span><b>{company.name||"—"}</b><small>{company.slug||""}</small></span></div></td><td><span className={`badge ${company.status||"unknown"}`}>{statusLabel(company.status)}</span></td><td>{company.orders_today??"Indisponível"}</td><td>{company.revenue_month_cents==null?"Indisponível":moneyFromCents(company.revenue_month_cents)}</td><td><Link className="secondary compact" to={`/companies/${company.id}`}>Detalhe</Link></td></tr>)}</tbody></table></div>:<div className="muted-pad">A consulta confirmou zero empresas recentes.</div>}</section>
    <div className="notice warn"><AlertTriangle size={18}/><div><b>Indicadores ainda não expostos pelo contrato</b><p>Ticket médio e pedidos concluídos só devem aparecer quando o Rails fornecer o denominador elegível do mesmo período. Também faltam série por loja, pedidos por hora, caixa por loja, distinção bruto/líquido/recebido, canal, estorno e fuso de cada loja. A média diária acima é total do período dividido pelo número de dias retornados pela série ({periodDays}), incluindo dias sem vendas.</p></div></div>
  </>;
}

function CompanyLogo({company}) { const name=company?.name||"Empresa"; const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0]).join("").toUpperCase(); return <span className="company-logo"><img src={company?.logo_url||""} alt={`Logo de ${name}`} onError={event=>{event.currentTarget.style.display="none";event.currentTarget.nextElementSibling.style.display="grid";}}/><span className="company-logo-fallback">{initials||"E"}</span></span>; }
function DataList({ items, labelKeys }) { if(!items?.length)return <div className="muted-pad">Sem registros retornados.</div>; return <ul className="data-list">{items.slice(0,8).map((it,i)=><li key={it.id||i}><span className={it.logo_url?"company-list-item":""}>{it.logo_url&&<CompanyLogo company={it}/>}<span>{labelKeys.map(k=>it?.[k]).filter(Boolean).join(" · ")||`Registro ${i+1}`}</span></span><small>{it.status||it.created_at||""}</small></li>)}</ul>; }
function statusLabel(status) { return ({active:"Ativa",trial:"Teste",inactive:"Inativa",suspended:"Suspensa",canceled:"Cancelada",overdue:"Em atraso",pending:"Pendente",dns_error:"Erro DNS"})[status]||status||"—"; }
function Companies() {
  const {user}=useAuth(); const {data,error,loading,retry}=useLoad(()=>api.companies()); const [query,setQuery]=useState(""); const [status,setStatus]=useState("all"); const [impersonatingId,setImpersonatingId]=useState(null);
  if(loading)return <Loading/>; if(error)return <><PageTitle title="Empresas" subtitle="Cadastro multiempresa e seus responsáveis."/><ErrorState error={error} retry={retry}/></>;
  const rows=(data?.companies||[]).filter(c=>(status==="all"||c.status===status)&&`${c.name} ${c.slug} ${c.status}`.toLowerCase().includes(query.toLowerCase()));
  const canImpersonate=user?.global_role==="super_admin";
  const enterCompany=async(company)=>{setImpersonatingId(company.id);try{const result=await api.impersonateCompany(company.id);window.location.assign(companyImpersonationUrl(result));}catch(error){setImpersonatingId(null);window.alert(error.message||"Não foi possível entrar na empresa.");}};
  return <><PageTitle title="Empresas" subtitle={`${rows.length} registro(s) · dados do ambiente local`} actions={<Link className="primary" to="/companies/new"><span>＋</span> Nova empresa</Link>}/>
    <section className="panel table-panel"><div className="toolbar"><label className="searchbox"><Search size={17}/><input placeholder="Buscar nome, slug ou status" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filtrar por status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Todos os status</option><option value="active">Ativas</option><option value="trial">Em teste</option><option value="inactive">Inativas</option><option value="suspended">Suspensas</option></select><button className="secondary" onClick={retry}><RefreshCw size={15}/> Atualizar</button></div>
      {rows.length?<div className="table-scroll"><table><thead><tr><th>Empresa</th><th>Slug / domínio</th><th>Status</th><th>Assinatura cadastrada</th><th>Administradores</th><th>Ações</th></tr></thead><tbody>{rows.map(c=><tr key={c.id}><td><div className="company-cell"><CompanyLogo company={c}/><span><b>{c.name}</b><small>{c.responsible_email||"—"}</small></span></div></td><td><span className="mono">{c.slug||"—"}</span><small>{c.primary_domain||c.custom_domain||""}</small></td><td><span className={`badge ${c.status||"unknown"}`}>{statusLabel(c.status)}</span></td><td>{moneyFromCents(c.subscription_price_cents)}<small>Valor da assinatura; não confirma recebimento</small></td><td>{c.admin_users_count ?? c.admin_users?.length ?? "—"}</td><td><div className="row-actions"><Link className="secondary compact" to={`/companies/${c.id}`}>Detalhes</Link>{canImpersonate&&<button className="secondary compact" disabled={impersonatingId===c.id} onClick={()=>enterCompany(c)}><LogIn size={14}/>{impersonatingId===c.id?"Entrando…":"Acessar"}</button>}</div></td></tr>)}</tbody></table></div>:<div className="empty-state"><Building2/><h2>Nenhuma empresa</h2><p>A API não retornou empresas com esses filtros.</p></div>}
    </section></>;
}

function CompanyDetails() {
  const {id}=useParams(); const {data,error,loading,retry}=useLoad(()=>api.company(id),[id]); const notify=useContext(ToastContext); const [busy,setBusy]=useState(false); const [admin,setAdmin]=useState({name:"",email:"",phone:"",password:""}); const [adminError,setAdminError]=useState("");
  if(loading)return <Loading/>; if(error)return <><PageTitle title="Empresa"/><ErrorState error={error} retry={retry}/></>;
  const c=data?.company||{};
  const localStorePath=c.slug?`/loja/${encodeURIComponent(c.slug)}`:null;
  const changeStatus=async(active)=>{if(!window.confirm(`${active?"Ativar":"Suspender"} ${c.name}? A alteração será feita no banco local pela API existente.`))return;setBusy(true);try{await (active?api.activateCompany(id):api.deactivateCompany(id));notify("Status atualizado no ambiente local.","success");retry();}catch(e){notify(e.message,"error");reportError(e,"api");}finally{setBusy(false);}};
  return <><PageTitle title={c.name||"Detalhes da empresa"} subtitle={`Registro local · ID ${c.id}`} actions={<><Link className="secondary" to="/companies">← Empresas</Link><Link className="primary" to={`/companies/${id}/edit`}>Editar</Link></>}/>
   <div className="grid-two"><section className="panel"><h2>Identificação e operação</h2><KeyValues values={[["Nome",c.name],["Slug",c.slug],["Status",statusLabel(c.status)],["Domínio principal",c.primary_domain||c.custom_domain],["Fuso horário",c.timezone],["Criada em",formatDate(c.created_at)]]}/>{localStorePath&&<div className="store-preview"><div><b>Endereço local da loja</b><code>{window.location.origin}{localStorePath}</code><small>{c.status==="active"?"A loja está ativa e pode ser aberta.":"Esta empresa está em teste. Ative-a para liberar a página pública; o endereço usa o slug acima."}</small></div>{c.status==="active"&&<a className="secondary compact" href={localStorePath} target="_blank" rel="noreferrer">Abrir loja local</a>}</div>}</section><section className="panel"><h2>Contrato e contato</h2><KeyValues values={[["Mensalidade definida para a empresa",moneyFromCents(c.monthly_price_cents)],["Dia de vencimento",c.billing_due_day?`Todo dia ${c.billing_due_day}`:"Não configurado"],["Próximo vencimento previsto",formatDate(c.next_billing_due_date)],["Cobrança automática",c.automatic_billing_enabled?"Habilitada":"Desabilitada"],["Lembrete de vencimento",c.billing_reminder_enabled?"Habilitado":"Desabilitado"],["Antecedência de emissão",`${c.invoice_issue_advance_days??0} dia(s)`],["Valor da assinatura atual",moneyFromCents(c.subscription_price_cents)],["Status da assinatura",billingStatus(c.subscription_status)],["Responsável",c.responsible_name],["E-mail",c.responsible_email],["Telefone",c.responsible_phone]]}/><p className="muted small">Vencimento e mensalidade são previsões administrativas. Não representam pagamento recebido nem geram fatura ou cobrança.</p></section></div>
   {c.internal_note&&<section className="panel"><h2>Observações administrativas</h2><p>{c.internal_note}</p></section>}
   <section className="panel"><h2>Administradores associados</h2>{(c.admin_users||[]).length?<><DataList items={c.admin_users} labelKeys={["name","email"]}/>{c.status==="active"&&c.slug&&<a className="secondary compact admin-login-link" href={`${localStorePath}/login`} target="_blank" rel="noreferrer">Abrir login da loja</a>}</>:<form className="admin-repair" onSubmit={async event=>{event.preventDefault();setAdminError("");if(!window.confirm(`Criar o primeiro administrador de ${c.name} usando somente a API e o banco LOCAL?`))return;setBusy(true);try{await api.createCompanyAdmin(id,admin);setAdmin({name:"",email:"",phone:"",password:""});notify("Administrador associado à empresa local.","success");retry();}catch(e){setAdminError(e.message);reportError(e,"api");}finally{setBusy(false);}}}><div className="notice warn"><AlertTriangle size={17}/><span>Esta empresa está sem administrador vinculado. Informe os dados da conta da loja. A senha será enviada diretamente à API Rails local; e-mails já cadastrados não serão elevados nem vinculados automaticamente.</span></div><div className="form-grid">{[["name","Nome do administrador","text"],["email","E-mail de acesso","email"],["phone","Telefone (opcional)","tel"],["password","Senha inicial (mínimo 8)","password"]].map(([key,label,type])=><label key={key}>{label}<input type={type} value={admin[key]} onChange={e=>setAdmin(value=>({...value,[key]:e.target.value}))} required={key!=="phone"} minLength={key==="password"?8:undefined} autoComplete={key==="password"?"new-password":undefined}/></label>)}</div>{adminError&&<div className="notice danger" role="alert">{adminError}</div>}<button className="primary" disabled={busy}>{busy?"Criando…":"Criar administrador local"}</button></form>}</section>
   <div className="actions-row">{c.status==="active"?<button className="secondary" disabled={busy} onClick={()=>changeStatus(false)}>Suspender empresa</button>:<button className="primary" disabled={busy} onClick={()=>changeStatus(true)}>Ativar empresa</button>}</div>
  </>;
}
function KeyValues({values}) { return <dl className="key-values">{values.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v??"—"}</dd></div>)}</dl>; }
const moneyFromCents = (value) => value == null ? "Não informado" : Number(value / 100).toLocaleString("pt-BR", {style:"currency",currency:"BRL"});
const formatDate = (value) => value ? new Date(value).toLocaleDateString("pt-BR") : "Não informado";
const billingStatus = (value) => ({active:"Ativa",trial:"Em teste",overdue:"Em atraso",suspended:"Suspensa",canceled:"Cancelada"})[value] || value || "Não informado";
function nextBillingPreview(day, timezone="America/Sao_Paulo") { const due=Number(day); if(!Number.isInteger(due)||due<1||due>28)return "Informe um dia entre 1 e 28"; const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:timezone,year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date()).map(p=>[p.type,p.value]));let year=Number(parts.year),month=Number(parts.month),today=Number(parts.day);if(today>due){month+=1;if(month>12){month=1;year+=1;}}return new Date(Date.UTC(year,month-1,due,12)).toLocaleDateString("pt-BR",{timeZone:timezone,day:"2-digit",month:"long",year:"numeric"}); }

function EditCompany() {
  const {id}=useParams(); const {data,error,loading,retry}=useLoad(()=>api.company(id),[id]); const notify=useContext(ToastContext); const nav=useNavigate();
  const [form,setForm]=useState(null),[busy,setBusy]=useState(false),[saveError,setSaveError]=useState("");
  useEffect(()=>{const company=data?.company;if(company)setForm({name:company.name||"",slug:company.slug||"",responsible_name:company.responsible_name||"",responsible_email:company.responsible_email||"",responsible_phone:company.responsible_phone||"",timezone:company.timezone||"America/Sao_Paulo",default_locale:company.default_locale||"pt-BR",custom_domain:company.custom_domain||"",monthly_price_brl:company.monthly_price_cents==null?"":(company.monthly_price_cents/100).toFixed(2).replace(".",","),billing_due_day:String(company.billing_due_day??20),automatic_billing_enabled:company.automatic_billing_enabled??false,billing_reminder_enabled:company.billing_reminder_enabled??true,invoice_issue_advance_days:String(company.invoice_issue_advance_days??0),internal_note:company.internal_note||""});},[data]);
  if(loading)return <Loading/>; if(error)return <><PageTitle title="Editar empresa"/><ErrorState error={error} retry={retry}/></>;
  const change=(key,value)=>setForm(current=>({...current,[key]:value}));
  const submit=async(event)=>{event.preventDefault();if(!window.confirm("Salvar estas alterações na empresa do banco LOCAL? A API Rails aplicará as permissões e validações atuais."))return;setBusy(true);setSaveError("");const {monthly_price_brl,billing_due_day,invoice_issue_advance_days,...fields}=form;const cents=monthly_price_brl.trim()===""?null:Math.round(Number(monthly_price_brl.replace(",","."))*100);const due=Number(billing_due_day),advance=Number(invoice_issue_advance_days);if(cents!==null&&(!Number.isFinite(cents)||cents<0)){setSaveError("Informe uma mensalidade válida.");setBusy(false);return;}if(!Number.isInteger(due)||due<1||due>28||!Number.isInteger(advance)||advance<0||advance>30){setSaveError("Vencimento deve ser de 1 a 28 e antecedência de 0 a 30 dias.");setBusy(false);return;}try{await api.updateCompany(id,{company:{...fields,billing_due_day:due,invoice_issue_advance_days:advance,monthly_price_cents:cents}});notify("Empresa atualizada no ambiente local.","success");nav(`/companies/${id}`);}catch(e){setSaveError(e.message);reportError(e,"api");}finally{setBusy(false);}};
  return <><PageTitle title={`Editar ${data?.company?.name||"empresa"}`} subtitle="Atualização pelo endpoint Master existente; nada é salvo até confirmar." actions={<Link className="secondary" to={`/companies/${id}`}>Cancelar</Link>}/><form className="panel form-panel" onSubmit={submit}><div className="notice warn"><AlertTriangle size={18}/><span>Esta ação altera somente o banco configurado pela API local. Não use informações de produção durante testes.</span></div><div className="form-grid">{[["name","Nome","text"],["slug","Slug","text"],["responsible_name","Responsável","text"],["responsible_email","E-mail","email"],["responsible_phone","Telefone","tel"],["timezone","Fuso horário","text"],["default_locale","Idioma","text"],["custom_domain","Domínio personalizado","text"]].map(([key,label,type])=><label key={key}>{label}<input type={type} value={form?.[key]||""} onChange={e=>change(key,e.target.value)}/></label>)}</div><section className="billing-config"><h2>Configuração financeira</h2><div className="form-grid"><label>Mensalidade individual (R$)<input inputMode="decimal" value={form?.monthly_price_brl||""} onChange={e=>change("monthly_price_brl",e.target.value)} placeholder="Ex.: 200,00"/></label><label>Dia fixo de vencimento (1 a 28)<input type="number" min="1" max="28" value={form?.billing_due_day||"20"} onChange={e=>change("billing_due_day",e.target.value)}/></label><label>Antecedência prevista para emissão (dias)<input type="number" min="0" max="30" value={form?.invoice_issue_advance_days??"0"} onChange={e=>change("invoice_issue_advance_days",e.target.value)}/></label><label className="check-field"><input type="checkbox" checked={!!form?.automatic_billing_enabled} onChange={e=>change("automatic_billing_enabled",e.target.checked)}/> Preferência: cobrança automática</label><label className="check-field"><input type="checkbox" checked={!!form?.billing_reminder_enabled} onChange={e=>change("billing_reminder_enabled",e.target.checked)}/> Preferência: lembrete de vencimento</label></div><div className="billing-preview"><b>Resumo antes de salvar</b><span>Mensalidade prevista: {form?.monthly_price_brl?`R$ ${form.monthly_price_brl}`:"não informada"} · próximo vencimento: {nextBillingPreview(form?.billing_due_day,form?.timezone||"America/Sao_Paulo")}</span><small>Estas preferências ficam registradas. Cobranças, Pix e lembretes automáticos ainda não são executados nem confirmam pagamento.</small></div></section><label className="full-width-field">Observações administrativas<textarea rows="3" value={form?.internal_note||""} onChange={e=>change("internal_note",e.target.value)}/></label>{saveError&&<div role="alert" className="notice danger">{saveError}</div>}<button className="primary" disabled={busy||!form}>{busy?"Salvando…":"Salvar alterações locais"}</button></form></>;
}

function NewCompany() {
  const notify=useContext(ToastContext), nav=useNavigate(); const [form,setForm]=useState({name:"",slug:"",responsible_name:"",responsible_email:"",responsible_phone:"",admin_password:"",status:"active",custom_domain:"",monthly_price_brl:"",billing_due_day:"20",automatic_billing_enabled:false,billing_reminder_enabled:true,invoice_issue_advance_days:"0",internal_note:""}); const [credentialsReady,setCredentialsReady]=useState(false); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  const change=(key,value)=>setForm(v=>({...v,[key]:value}));
  const submit=async(e)=>{e.preventDefault();if(!window.confirm("Criar esta empresa usando CompanyOnboardingService no banco LOCAL? Nenhuma instância WhatsApp será criada."))return;setBusy(true);setError("");
    const amount=form.monthly_price_brl.trim()===""?null:Math.round(Number(form.monthly_price_brl.replace(",","."))*100);const due=Number(form.billing_due_day),advance=Number(form.invoice_issue_advance_days);if(amount!==null&&(!Number.isFinite(amount)||amount<0)){setError("Informe uma mensalidade válida.");setBusy(false);return;}if(!Number.isInteger(due)||due<1||due>28||!Number.isInteger(advance)||advance<0||advance>30){setError("Vencimento deve ser de 1 a 28 e antecedência de 0 a 30 dias.");setBusy(false);return;}const {monthly_price_brl,billing_due_day,invoice_issue_advance_days,...fields}=form;const company={...fields,billing_due_day:due,invoice_issue_advance_days:advance,monthly_price_cents:amount};
    try { const existing=await api.companies(); const normalizedSlug=form.slug.trim().toLowerCase(); const same=(existing?.companies||[]).find(row=>(normalizedSlug&&row.slug?.toLowerCase()===normalizedSlug)||row.responsible_email?.toLowerCase()===form.responsible_email.trim().toLowerCase()); if(same){setError(`Já existe um cadastro compatível (${same.name}, slug ${same.slug}). Abra os detalhes antes de tentar novamente.`);setBusy(false);return;} } catch(err) { setError(`Não foi possível verificar duplicidade antes do cadastro: ${err.message}. Nenhum cadastro foi enviado.`);setBusy(false);return; }
    try{const result=await api.createCompany({company,options:{create_whatsapp_instance:false,create_default_settings:true,create_default_templates:true,create_default_payment_methods:true,enable_public_site:true,enable_admin_panel:true,enable_motoboy_area:true}});const created=result?.company||result?.payload?.company; if(!created?.id||!result?.admin_user){throw new Error("A API não confirmou empresa e administrador. Confira a lista antes de tentar novamente; não repita o envio para evitar duplicidade.");}setForm(value=>({...value,admin_password:""}));setCredentialsReady(false);notify("Empresa e administrador criados pela API Rails local.","success");nav(`/companies/${created.id}`);}
    catch(err){setError(err.message);notify(err.message,"error");reportError(err,"api");}finally{setBusy(false);}
  };
  return <><PageTitle title="Nova empresa" subtitle="Provisionamento pelo serviço existente. WhatsApp automático desativado neste formulário local." actions={<Link className="secondary" to="/companies">Cancelar</Link>}/>
    <form className="panel form-panel" onSubmit={submit} autoComplete="off"><div className="notice warn"><AlertTriangle size={18}/><span>O envio grava dados no banco local. O formulário não foi submetido nesta sessão. Não use dados reais de clientes.</span></div>
      <div className="form-grid">{[["name","Nome da empresa","text"],["slug","Slug","text"],["responsible_name","Nome do administrador","text"],["responsible_email","E-mail do administrador","email"],["responsible_phone","Telefone","tel"],["admin_password","Senha inicial (mínimo 8)","password"],["custom_domain","Domínio personalizado (opcional)","text"]].map(([key,label,type])=><label key={key}>{label}<input name={`company-onboarding-${key}`} type={type} value={form[key]} onChange={e=>change(key,e.target.value)} required={!key.includes("custom_domain")} minLength={type==="password"?8:undefined} autoComplete="new-password" readOnly={(key==="responsible_email"||key==="admin_password")&&!credentialsReady} onFocus={key==="responsible_email"||key==="admin_password"?()=>setCredentialsReady(true):undefined}/></label>)}
      <label>Status inicial<select value={form.status} onChange={e=>change("status",e.target.value)}><option value="active">Ativa</option><option value="trial">Em teste</option></select></label></div>
      <section className="billing-config"><h2>Configuração financeira</h2><div className="form-grid"><label>Mensalidade individual (R$)<input inputMode="decimal" value={form.monthly_price_brl} onChange={e=>change("monthly_price_brl",e.target.value)} placeholder="Ex.: 200,00"/></label><label>Dia fixo de vencimento (1 a 28)<input type="number" min="1" max="28" required value={form.billing_due_day} onChange={e=>change("billing_due_day",e.target.value)}/></label><label>Antecedência prevista para emissão (dias)<input type="number" min="0" max="30" required value={form.invoice_issue_advance_days} onChange={e=>change("invoice_issue_advance_days",e.target.value)}/></label><label className="check-field"><input type="checkbox" checked={form.automatic_billing_enabled} onChange={e=>change("automatic_billing_enabled",e.target.checked)}/> Preferência: cobrança automática</label><label className="check-field"><input type="checkbox" checked={form.billing_reminder_enabled} onChange={e=>change("billing_reminder_enabled",e.target.checked)}/> Preferência: lembrete de vencimento</label></div><div className="billing-preview"><b>Resumo da configuração</b><span>Mensalidade prevista: {form.monthly_price_brl.trim()?`R$ ${form.monthly_price_brl}`:"não informada"} · próximo vencimento: {nextBillingPreview(form.billing_due_day)}</span><small>Estas preferências ficam registradas. Cobranças, Pix e lembretes automáticos ainda não são executados nem confirmam pagamento.</small></div></section>
      <label className="full-width-field">Observações administrativas<textarea rows="3" value={form.internal_note} onChange={e=>change("internal_note",e.target.value)}/></label><div className="notice info">A mensalidade e o vencimento são previsões administrativas. Faturas, Pix, confirmação de pagamento e avisos ainda dependem de integração financeira. Todos os recursos da plataforma ficam disponíveis para a empresa.</div>
      {error&&<div role="alert" className="notice danger">{error}</div>}<button className="primary" disabled={busy}>{busy?"Criando…":"Criar empresa local"}</button>
    </form></>;
}

const sections={
  "/users":["Equipe Master",api.users,"users"],
  "/roles":["Funções e permissões",api.roles,"roles"], "/invites":["Convites Master",api.invites,"invites"],
  "/subscriptions":["Mensalidades",api.subscriptions,"subscriptions"],
  "/audit":["Auditoria",api.auditLogs,"audit_logs"], "/support":["Suporte",api.tickets,"tickets"],
  "/alerts":["Alertas do sistema",api.systemAlerts,"system_alerts"], "/notifications":["Notificações Master",api.notifications,"notifications"],
};
const teamTabs=[["/users","Usuários"],["/roles","Funções"],["/invites","Convites"]];
const financeTabs=[["/finance","Visão financeira"],["/subscriptions","Mensalidades"]];
const monitoringTabs=[["/alerts","Alertas"],["/notifications","Sino"],["/diagnostics","Diagnósticos"]];
function SectionTabs({items}){const loc=useLocation();return <nav className="section-tabs" aria-label="Navegação da seção">{items.map(([path,label])=><Link key={path} className={isNavActive(path,loc.pathname)?"active":""} to={path}>{label}</Link>)}</nav>;}
function ResourcePage({title,loader,keyName,description}) { const {data,error,loading,retry}=useLoad(loader); const tabs=title==="Equipe Master"||title==="Funções e permissões"||title==="Convites Master"?teamTabs:title==="Mensalidades"?financeTabs:title==="Alertas do sistema"||title==="Notificações Master"?monitoringTabs:null; if(loading)return <Loading/>; const records=keyName?data?.[keyName]:data; return <>{tabs&&<SectionTabs items={tabs}/>}<PageTitle title={title} subtitle={description||"Dados disponíveis para consulta nesta seção."} actions={<button className="secondary" onClick={retry}><RefreshCw size={15}/> Atualizar</button>}/>{error?<ErrorState error={error} retry={retry}/>:<RecordsView title={title} records={records} />}</>; }
const fieldLabels={name:"Nome",email:"E-mail",domain:"Domínio",status:"Status",action:"Ação",subject:"Assunto",company_name:"Empresa",slug:"Slug",created_at:"Criado",updated_at:"Atualizado",role:"Função",global_role:"Função global",id:"ID",description:"Descrição",category:"Categoria",severity:"Severidade",title:"Título",type:"Tipo",is_primary:"Principal",domain_type:"Tipo de domínio",ssl_status:"Estado SSL",last_checked_at:"Última verificação",responsible_email:"E-mail responsável",users_count:"Usuários",monthly_price_cents:"Mensalidade prevista",price_cents:"Mensalidade prevista",subscription_status:"Estado da mensalidade",current_period_end:"Vencimento",plan_name:"Plano legado",company:"Empresa",actor_name:"Responsável",event_type:"Evento"};
const fieldOrder={users:["name","email","global_role","status","created_at"],roles:["name","description","status"],invites:["email","role","status","created_at"],subscriptions:["company","status","price_cents","current_period_end"],audit_logs:["created_at","action","actor_name","company_name","subject"],tickets:["subject","company_name","status","severity","created_at"],system_alerts:["title","category","severity","status","created_at"],notifications:["title","category","status","created_at"]};
function displayField(key,value){if(value==null||value==="")return "—";if(key==="company"&&typeof value==="object")return value.name||value.slug||`Empresa ${value.id||""}`;if(key.endsWith("_cents"))return moneyFromCents(value);if(key.endsWith("_at"))return formatDate(value);if(typeof value==="boolean")return value?"Sim":"Não";if(typeof value==="object")return "Detalhe indisponível";return String(value);}
function RecordsView({title,records}){const rows=Array.isArray(records)?records:records&&typeof records==="object"?[records]:[];if(records==null)return <section className="panel empty-state"><CircleHelp/><h2>Recurso indisponível</h2><p>A resposta não trouxe a lista esperada para esta tela. Nenhuma consulta adicional foi feita.</p></section>;if(!rows.length)return <section className="panel empty-state"><CircleHelp/><h2>Nenhum registro encontrado</h2><p>A consulta confirmou uma lista vazia para esta seção.</p></section>;const route=title==="Equipe Master"?"users":title==="Funções e permissões"?"roles":title==="Convites Master"?"invites":title==="Mensalidades"?"subscriptions":title==="Auditoria"?"audit_logs":title==="Suporte"?"tickets":title==="Alertas do sistema"?"system_alerts":"notifications";const preferred=fieldOrder[route]||[];const available=[...preferred.filter(k=>rows.some(r=>r&&Object.hasOwn(r,k))),...Object.keys(rows[0]||{}).filter(k=>!preferred.includes(k)&&fieldLabels[k]&&!/(token|secret|password|credential|authorization|api.?key|private.?key)/i.test(k))].slice(0,6);return <section className="panel table-panel"><div className="table-scroll"><table><thead><tr>{available.map(k=><th key={k}>{fieldLabels[k]}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={row.id||i}>{available.map(k=><td key={k}>{displayField(k,row[k])}</td>)}</tr>)}</tbody></table></div><small className="muted">{rows.length} registro(s) · campos de credenciais não são exibidos</small></section>;}

function Domains() {const {data,error,loading,retry}=useLoad(()=>api.domains());if(loading)return <Loading/>;return <><PageTitle title="Domínios" subtitle="Domínios e estados registrados. DNS/SSL não são verificados ao vivo nesta tela." actions={<button className="secondary" onClick={retry}><RefreshCw size={15}/> Atualizar</button>}/>{error?<ErrorState error={error} retry={retry}/>:<><div className="notice warn"><AlertTriangle size={18}/><span>A verificação ao vivo de DNS/SSL não está disponível nesta tela; os estados abaixo são apenas os últimos registros recebidos.</span></div><section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Empresa</th><th>Domínio</th><th>Tipo</th><th>Principal</th><th>Estado registrado</th><th>SSL registrado</th><th>Última verificação</th></tr></thead><tbody>{(data?.domains||[]).map(d=><tr key={d.id}><td><b>{d.company?.name||"—"}</b><small>{d.company?.slug||""}</small></td><td className="mono">{d.domain}</td><td>{d.domain_type||"—"}</td><td>{d.is_primary?"Sim":"Não"}</td><td><span className={`badge ${d.status||"unknown"}`}>{statusLabel(d.status)}</span></td><td>{d.ssl_status||"Desconhecido"}</td><td>{formatDate(d.last_checked_at)}</td></tr>)}</tbody></table></div>{!data?.domains?.length&&<div className="muted-pad">A consulta confirmou zero domínios registrados.</div>}</section></>}</>;}

function Finance() {
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState({ loading: true, error: null, metrics: null, charges: null });
  useEffect(() => {
    let live = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    Promise.all([api.finance(), api.financeCharges()])
      .then(([metrics, charges]) => live && setState({ loading: false, error: null, metrics, charges }))
      .catch((error) => live && setState({ loading: false, error, metrics: null, charges: null }));
    return () => { live = false; };
  }, [refresh]);

  if (state.loading) return <Loading />;
  if (state.error) return <><PageTitle title="Financeiro ReplyMesh"/><ErrorState error={state.error} retry={() => setRefresh((value) => value + 1)} /></>;

  const metrics = state.metrics?.metrics || {};
  const rows = state.charges?.cobrancas || [];
  const money = (cents) => moneyFromCents(cents);

  return <>
    <SectionTabs items={financeTabs}/>
    <PageTitle title="Financeiro ReplyMesh" subtitle="Previsões administrativas por empresa; não são cobranças emitidas nem pagamentos recebidos." actions={<button className="secondary" onClick={() => setRefresh((value) => value + 1)}><RefreshCw size={15}/> Atualizar</button>} />
    <div className="notice info"><Wallet size={18}/><span>A previsão usa a mensalidade cadastrada em cada empresa ativa ou em teste. Planos não são usados nesse cálculo. Faturas, Pix, recebimentos e inadimplência ainda não têm registro financeiro integrado.</span></div>
    <div className="stats-grid">
      <Stat label="Previsão mensal cadastrada" value={money(metrics.monthly_forecast_cents ?? metrics.mrr_cents)} />
      <Stat label="Previsão anualizada" value={money(metrics.annual_forecast_cents ?? metrics.arr_cents)} />
      <Stat label="Empresas ativas" value={metrics.active_companies ?? "—"} />
      <Stat label="Empresas em teste" value={metrics.trial_companies ?? "—"} />
      <Stat label="Recebido confirmado" value="Não disponível" />
      <Stat label="Atrasos confirmados" value="Não disponível" />
    </div>
    <section className="panel">
      <h2>Previsão mensal por empresa</h2>
      <div className="table-scroll"><table><thead><tr><th>Empresa</th><th>Status</th><th>Mensalidade prevista</th><th>Próximo vencimento previsto</th><th>Preferências registradas</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.company?.id || row.id}>
          <td><b>{row.company?.name || "—"}</b><small>{row.company?.slug || ""}</small></td>
          <td>{statusLabel(row.company?.status || row.status)}</td>
          <td>{money(row.company?.monthly_price_cents ?? row.monthly_price_cents)}</td>
          <td>{formatDate(row.company?.next_billing_due_date)}</td>
          <td>{row.company?.automatic_billing_enabled ? "Cobrança automática preferida" : "Cobrança manual"}; lembrete {row.company?.billing_reminder_enabled ? "preferido" : "desativado"}</td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length && <div className="muted-pad">Nenhuma empresa ativa ou em teste possui mensalidade configurada.</div>}
    </section>
    <section className="panel"><h2>Limite dos dados atuais</h2><p>O sistema registra valores e preferências administrativas, mas ainda não possui faturas nem confirmação de recebimentos. Por isso, não declara empresas inadimplentes com base em status legado de assinatura. Nenhuma cobrança, Pix ou mensagem é gerada nesta tela.</p></section>
  </>;
}
function Stat({label,value}){return <article className="stat-card stat-card-plain"><span>{label}</span><strong>{value}</strong></article>;}

function Food99MasterConfig() {
  const { data, error, loading } = useLoad(() => api.companies());
  const notify = useContext(ToastContext);
  const companies = data?.companies || data?.items || [];
  const [companyId, setCompanyId] = useState("1");
  const [appId, setAppId] = useState("5764607699633834070");
  const [appShopId, setAppShopId] = useState("LAnchedo2r");
  const [environment, setEnvironment] = useState("sandbox");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  useEffect(() => { if (!companyId && companies[0]?.id) setCompanyId(String(companies[0].id)); }, [companies, companyId]);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setResult("");
    try {
      if (!secret) throw new Error("Digite o Secret somente nesta sessão do Master.");
      const impersonation = await api.impersonateCompany(companyId);
      const token = impersonation?.token || impersonation?.session_token;
      if (!token) throw new Error("A API não confirmou uma sessão temporária para a empresa.");
      const response = await fetch("/api/v1/store/food99/settings", { method: "PATCH", credentials: "same-origin", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, "X-Company-Id": String(companyId) }, body: JSON.stringify({ integration: { app_id: String(appId).trim(), app_shop_id: appShopId.trim(), app_secret: secret, environment, delivery_mode: "store", enabled: true } }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || payload.message || `Falha HTTP ${response.status}`);
      setSecret(""); setResult("Configuração sandbox salva na empresa selecionada. O Secret foi removido desta tela."); notify("99Food sandbox configurada pela sessão Master.", "success");
    } catch (e) { setResult(e.message || "Não foi possível salvar a configuração."); notify(e.message || "Falha ao configurar 99Food.", "error"); }
    finally { setBusy(false); }
  };
  return <section className="panel food99-master-panel"><div className="panel-heading"><div><h2>99Food · configuração Master</h2><p className="muted">Defina o aplicativo uma vez por empresa. O lojista apenas autoriza no portal 99Food.</p></div><span className="badge active">Sandbox</span></div>{loading?<Loading/>:error?<ErrorState error={error}/>:<form className="form-grid" onSubmit={submit}><label>Empresa<select value={companyId} onChange={e=>setCompanyId(e.target.value)}>{companies.map(company=><option key={company.id} value={company.id}>{company.name || company.slug} · ID {company.id}</option>)}</select></label><label>Ambiente<select value={environment} onChange={e=>setEnvironment(e.target.value)}><option value="sandbox">Sandbox</option><option value="production">Produção (bloqueada localmente)</option></select></label><label>App ID<input inputMode="numeric" value={appId} onChange={e=>setAppId(e.target.value)} /></label><label>AppShopID<input value={appShopId} onChange={e=>setAppShopId(e.target.value)} /></label><label className="full-width-field">Secret do aplicativo<input type="password" autoComplete="new-password" value={secret} onChange={e=>setSecret(e.target.value)} placeholder="Digite somente ao salvar" /></label><div className="full-width-field"><small className="muted">O Secret não é exibido, não é salvo no navegador e não aparece nos diagnósticos. A gravação usa a rota Store existente na empresa selecionada.</small></div>{result&&<div className={`notice ${result.startsWith("Configuração")?"success":"danger"}`} role="status">{result}</div>}<button className="primary" disabled={busy}>{busy?"Salvando…":"Salvar configuração 99Food"}</button></form>}</section>;
}
function Operations() { return <><PageTitle title="Operações" subtitle="Integrações e saúde operacional da plataforma."/><Food99MasterConfig/><section className="panel"><div className="notice warn"><AlertTriangle/><div><b>Evolution não consultada nesta tela</b><p>A rota Master de instâncias combina registros locais e consulta a Evolution Go. Para evitar tráfego externo nesta preparação, ela não é chamada automaticamente. Sem contrato dedicado de estado local, não apresentamos estado simulado como real.</p></div></div><div className="feature-grid"><div><h3>Pedidos, PDV e entregas</h3><p>Continuam no painel de cada empresa; o Master não duplica operações.</p></div><div><h3>WhatsApp</h3><p>Instâncias existentes permanecem sob gestão do backend. Ações de criar, desconectar ou reiniciar não são executadas aqui.</p></div><div><h3>FeatureGate</h3><p>Regras e catálogo comercial do backend foram preservados; esta interface não substitui as verificações Rails.</p></div></div></section></>; }

function Diagnostics() { const [items,setItems]=useState(getErrors()); useEffect(()=>subscribeErrors(setItems),[]); return <><SectionTabs items={monitoringTabs}/><PageTitle title="Diagnósticos locais" subtitle="Incidentes sanitizados desta aba; não são enviados à API nem gravados em disco." actions={<button className="secondary" onClick={clearErrors}>Limpar eventos</button>}/><section className="panel"><div className="notice info"><Shield/><div><b>Coleta local e segura</b><p>Tokens, pedidos, telefones, e-mails, cookies e stack traces não são armazenados. Loja, aparelho, marca/modelo e versão do frontend comercial ficam como “indisponível” porque não são coletados por este contrato.</p></div></div>{items.length?<div className="event-list">{items.map(e=><article key={e.id}><div><b>{e.name}</b><span className="badge">{e.category}</span><span className="badge">{e.count} ocorrência(s)</span></div><p>{e.message}</p><small>Loja: indisponível · Tipo: {e.category||"indisponível"} · Versão: {e.version||"indisponível"} · Horário: {new Date(e.at).toLocaleString()} · Navegador/SO: {e.browser||"indisponível"}/{e.platform||"indisponível"}</small></article>)}</div>:<div className="empty-state"><Bug/><h2>Nenhum incidente capturado</h2><p>“Nenhum incidente” significa que esta aba não registrou falhas. Falha ao consultar uma fonte e ausência de coleta são estados diferentes e permanecem sinalizados nas telas correspondentes.</p><button className="secondary" onClick={()=>reportError(new Error("Erro fictício de diagnóstico"),"simulado")}>Gerar evento fictício</button></div>}</section></>; }

function PageRoutes() { return <Routes><Route path="/login" element={<Login/>}/><Route path="/403" element={<Forbidden/>}/><Route element={<RequireAuth/>}><Route element={<Shell/>}><Route path="/" element={<Navigate to="/dashboard" replace/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/companies" element={<Companies/>}/><Route path="/companies/new" element={<NewCompany/>}/><Route path="/companies/:id/edit" element={<EditCompany/>}/><Route path="/companies/:id" element={<CompanyDetails/>}/><Route path="/domains" element={<Domains/>}/><Route path="/finance" element={<Finance/>}/><Route path="/store-performance" element={<StorePerformance/>}/>{Object.entries(sections).map(([path,[title,loader,key]])=><Route key={path} path={path} element={<ResourcePage title={title} loader={loader} keyName={key} />}/>)}<Route path="/operations" element={<Operations/>}/><Route path="/diagnostics" element={<Diagnostics/>}/><Route path="*" element={<NotFound/>}/></Route></Route></Routes>; }

function Root() { useEffect(()=>installGlobalDiagnostics(),[]); const previewBase = import.meta.env.BASE_URL === "/" ? "" : "/master"; return <ErrorBoundary><BrowserRouter basename={previewBase}><ToastHost><AuthProvider><PageRoutes/></AuthProvider></ToastHost></BrowserRouter></ErrorBoundary>; }

createRoot(document.getElementById("root")).render(<React.StrictMode><Root/></React.StrictMode>);
