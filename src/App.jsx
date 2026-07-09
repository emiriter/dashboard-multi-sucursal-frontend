import { useState, useEffect } from "react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";

const API_URL = "https://dashboard-multi-sucursal.onrender.com";

const COLORS = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

function fmtMoney(n) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
}

export default function App() {
  const [sucursal, setSucursal] = useState("");
  const [resumen, setResumen] = useState(null);
  const [porSucursal, setPorSucursal] = useState([]);
  const [topProductos, setTopProductos] = useState([]);
  const [tendencia, setTendencia] = useState([]);
  const [anomalias, setAnomalias] = useState([]);
  const [insights, setInsights] = useState("");
  const [loadingInsights, setLoadingInsights] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/resumen${sucursal ? `?sucursal=${sucursal}` : ""}`).then(r => r.json()).then(setResumen);
    fetch(`${API_URL}/api/ventas-por-sucursal`).then(r => r.json()).then(setPorSucursal);
    fetch(`${API_URL}/api/top-productos${sucursal ? `?sucursal=${sucursal}` : ""}`).then(r => r.json()).then(setTopProductos);
    fetch(`${API_URL}/api/tendencia-temporal${sucursal ? `?sucursal=${sucursal}` : ""}`).then(r => r.json()).then(setTendencia);
    fetch(`${API_URL}/api/anomalias`).then(r => r.json()).then(setAnomalias);
  }, [sucursal]);

  const generarInsights = async () => {
    setLoadingInsights(true);
    setInsights("");
    try {
      const url = `${API_URL}/api/insights${sucursal ? `?sucursal=${sucursal}` : ""}`;
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      setInsights(data.insights || "No se pudo generar el informe.");
    } catch (e) {
      setInsights("Error al generar insights. Verificá que el backend esté corriendo.");
    }
    setLoadingInsights(false);
  };

  if (!resumen) return <div style={{ padding: 40, fontFamily: "sans-serif" }}>Cargando...</div>;

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", background: "#0f1117", minHeight: "100vh", color: "#e5e7eb", padding: "24px 32px" }}>
      <header style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0 }}>📊 Dashboard de Ventas Multi-Sucursal</h1>
        <p style={{ color: "#9ca3af", marginTop: 4 }}>
          Portfolio project · Datos sintéticos · {resumen.rango_fechas.desde} a {resumen.rango_fechas.hasta}
        </p>
      </header>

      {/* Selector de sucursal */}
      <div style={{ marginBottom: 24 }}>
        <select
          value={sucursal}
          onChange={(e) => setSucursal(e.target.value)}
          style={{
            background: "#1a1d27", color: "#e5e7eb", border: "1px solid #2d3140",
            padding: "8px 14px", borderRadius: 8, fontSize: 14,
          }}
        >
          <option value="">Todas las sucursales</option>
          {resumen.sucursales.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}>
        <Kpi label="Monto total" value={fmtMoney(resumen.monto_total)} />
        <Kpi label="Ventas (tickets)" value={resumen.total_ventas.toLocaleString("es-AR")} />
        <Kpi label="Ticket promedio" value={fmtMoney(resumen.ticket_promedio)} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 20, marginBottom: 20 }}>
        {/* Ranking sucursales */}
        <Card title="Ranking de sucursales por facturación">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={porSucursal} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3140" horizontal={false} />
              <XAxis type="number" tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} />
              <YAxis dataKey="sucursal" type="category" width={90} tick={{ fill: "#e5e7eb", fontSize: 12 }} />
              <Tooltip formatter={(v) => fmtMoney(v)} contentStyle={{ background: "#1a1d27", border: "1px solid #2d3140" }} />
              <Bar dataKey="monto_total" radius={[0, 6, 6, 0]}>
                {porSucursal.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Top productos */}
        <Card title="Top productos por unidades vendidas">
          <div style={{ maxHeight: 300, overflowY: "auto" }}>
            {topProductos.map((p, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #232735", fontSize: 13 }}>
                <span>{p.producto}</span>
                <span style={{ color: "#9ca3af" }}>{p.unidades} u.</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Tendencia temporal */}
      <Card title="Tendencia de ventas en el tiempo" style={{ marginBottom: 20 }}>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={tendencia}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2d3140" />
            <XAxis dataKey="fecha" tick={{ fill: "#9ca3af", fontSize: 10 }} interval={14} />
            <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `${(v / 1e3).toFixed(0)}k`} />
            <Tooltip formatter={(v) => fmtMoney(v)} contentStyle={{ background: "#1a1d27", border: "1px solid #2d3140" }} />
            <Line type="monotone" dataKey="monto_total" stroke="#4f46e5" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Anomalías */}
      <Card title="Variaciones recientes por sucursal (últimos 10 días vs 10 anteriores)" style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {anomalias.map((a) => (
            <div key={a.sucursal} style={{
              background: "#1a1d27", padding: "10px 12px", borderRadius: 8,
              border: `1px solid ${Math.abs(a.variacion_pct) > 15 ? "#f59e0b" : "#2d3140"}`,
            }}>
              <div style={{ fontSize: 12, color: "#9ca3af" }}>{a.sucursal}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: a.variacion_pct >= 0 ? "#10b981" : "#ef4444" }}>
                {a.variacion_pct >= 0 ? "▲" : "▼"} {a.variacion_pct}%
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Insights IA */}
      <Card title="🤖 Informe generado por IA">
        <button
          onClick={generarInsights}
          disabled={loadingInsights}
          style={{
            background: "#4f46e5", color: "white", border: "none", padding: "10px 20px",
            borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer", marginBottom: 16,
          }}
        >
          {loadingInsights ? "Generando informe..." : "Generar informe con IA"}
        </button>
        {insights && (
          <div style={{ whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.6, color: "#d1d5db", background: "#1a1d27", padding: 16, borderRadius: 8 }}>
            {insights}
          </div>
        )}
      </Card>
    </div>
  );
}

function Kpi({ label, value }) {
  return (
    <div style={{ background: "#1a1d27", border: "1px solid #2d3140", borderRadius: 12, padding: "18px 20px" }}>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function Card({ title, children, style }) {
  return (
    <div style={{ background: "#1a1d27", border: "1px solid #2d3140", borderRadius: 12, padding: 20, ...style }}>
      <h3 style={{ fontSize: 14, fontWeight: 600, color: "#e5e7eb", marginTop: 0, marginBottom: 14 }}>{title}</h3>
      {children}
    </div>
  );
}
