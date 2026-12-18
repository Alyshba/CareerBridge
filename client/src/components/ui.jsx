import { useEffect, useState } from "react";
import Loader from "./Loader";
import Icon from "./Icon";

const PALETTE = ["#ff4328", "#1a1714", "#f5a623", "#2f8f6b", "#5b6ee1", "#c2410c", "#8a8578", "#b2307f"];

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="page-head">
    <h1>{title}</h1>
    {subtitle && <p className="muted">{subtitle}</p>}
    {children}
  </div>
);

export const Card = ({ title, actions, children }) => (
  <div className="card">
    {(title || actions) && (
      <div className="card-head">
        <h3>{title}</h3>
        <div>{actions}</div>
      </div>
    )}
    {children}
  </div>
);

const useCountUp = (target) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof target !== "number") return;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 800, 1);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return typeof target === "number" ? n : target;
};

export const Stat = ({ label, value, icon, tone = "" }) => {
  const shown = useCountUp(value ?? 0);
  return (
    <div className="stat">
      {icon && (
        <span className={`stat-icon ${tone}`}>
          <Icon name={icon} />
        </span>
      )}
      <div className="value">{shown}</div>
      <div className="label">{label}</div>
    </div>
  );
};

export const Alert = ({ type = "error", children }) =>
  children ? <div className={`alert ${type}`}>{children}</div> : null;

export const Notice = ({ notice }) => (notice ? <Alert type={notice.type}>{notice.text}</Alert> : null);

export const Loading = () => <Loader />;

export const Async = ({ state, children }) => {
  if (state.loading && !state.data) return <Loading />;
  if (state.error) return <Alert>{state.error}</Alert>;
  if (!state.data) return null;
  return children(state.data);
};

export const Badge = ({ value }) => (
  <span className={`badge badge-${String(value).toLowerCase()}`}>{String(value).replace(/_/g, " ")}</span>
);

export const Field = ({ label, children }) => (
  <div className="field">
    <label>{label}</label>
    {children}
  </div>
);

export const Table = ({ columns, rows, empty = "Nothing here yet" }) => {
  if (!rows || rows.length === 0)
    return (
      <div className="empty">
        <Icon name="inbox" size={28} />
        <p>{empty}</p>
      </div>
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key || c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id ?? i}>
              {columns.map((c) => (
                <td key={c.key || c.label}>{c.render ? c.render(row) : (row[c.key] ?? "-")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const BarChart = ({ data = [], labelKey, valueKey }) => {
  if (data.length === 0) return <p className="muted">No data yet</p>;
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div className="bar-row" key={i}>
          <span className="bar-label">{String(d[labelKey]).replace(/_/g, " ")}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ "--w": `${((Number(d[valueKey]) || 0) / max) * 100}%`, animationDelay: `${i * 70}ms` }} />
          </div>
          <span className="bar-value">{d[valueKey]}</span>
        </div>
      ))}
    </div>
  );
};

export const DonutChart = ({ data = [], labelKey, valueKey }) => {
  const total = data.reduce((s, d) => s + (Number(d[valueKey]) || 0), 0);
  if (total === 0) return <p className="muted">No data yet</p>;
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" width="150" height="150">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#f1efe6" strokeWidth="16" />
        {data.map((d, i) => {
          const len = ((Number(d[valueKey]) || 0) / total) * c;
          const seg = (
            <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="16"
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" className="donut-seg" />
          );
          offset += len;
          return seg;
        })}
        <text x="70" y="70" textAnchor="middle" className="donut-total">{total}</text>
        <text x="70" y="88" textAnchor="middle" className="donut-caption">total</text>
      </svg>
      <ul className="legend">
        {data.map((d, i) => (
          <li key={i}>
            <i style={{ background: PALETTE[i % PALETTE.length] }} />
            {String(d[labelKey]).replace(/_/g, " ")}
            <b>{d[valueKey]}</b>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const AreaChart = ({ data = [], labelKey, valueKey }) => {
  if (data.length === 0) return <p className="muted">No data yet</p>;
  const W = 400, H = 150, pad = 14;
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  const x = (i) => (data.length > 1 ? pad + (i * (W - pad * 2)) / (data.length - 1) : W / 2);
  const y = (v) => H - pad - ((Number(v) || 0) / max) * (H - pad * 2);
  const pts = data.map((d, i) => [x(i), y(d[valueKey])]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0]},${H - pad} L${pts[0][0]},${H - pad} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="area">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff4328" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ff4328" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#areaFill)" />
        <path d={line} className="area-line" />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#fff" stroke="#ff4328" strokeWidth="2" />
        ))}
      </svg>
      <div className="area-labels">
        <span>{data[0][labelKey]}</span>
        <span>{data[data.length - 1][labelKey]}</span>
      </div>
    </div>
  );
};

export const Pagination = ({ page, totalPages, onChange }) =>
  totalPages > 1 ? (
    <div className="pagination">
      <button className="btn btn-small btn-light" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button className="btn btn-small btn-light" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  ) : null;