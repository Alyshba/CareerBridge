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

export const Stat = ({ label, value }) => (
  <div className="stat">
    <div className="value">{value ?? 0}</div>
    <div className="label">{label}</div>
  </div>
);

export const Alert = ({ type = "error", children }) =>
  children ? <div className={`alert ${type}`}>{children}</div> : null;

export const Loading = () => <p className="muted">Loading...</p>;

export const Async = ({ state, children }) => {
  if (state.loading && !state.data) return <Loading />;
  if (state.error) return <Alert>{state.error}</Alert>;
  if (!state.data) return null;
  return children(state.data);
};

export const Badge = ({ value }) => (
  <span className={`badge badge-${String(value).toLowerCase()}`}>
    {String(value).replace(/_/g, " ")}
  </span>
);

export const Field = ({ label, children }) => (
  <div className="field">
    <label>{label}</label>
    {children}
  </div>
);

export const Table = ({ columns, rows, empty = "Nothing here yet" }) => {
  if (!rows || rows.length === 0) return <p className="muted">{empty}</p>;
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
                <td key={c.key || c.label}>
                  {c.render ? c.render(row) : (row[c.key] ?? "-")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const BarChart = ({ data = [], labelKey, valueKey, color = "#1f3a5f" }) => {
  if (data.length === 0) return <p className="muted">No data yet</p>;
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div className="bar-row" key={i}>
          <span className="bar-label">{String(d[labelKey]).replace(/_/g, " ")}</span>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: `${((Number(d[valueKey]) || 0) / max) * 100}%`, background: color }}
            />
          </div>
          <span className="bar-value">{d[valueKey]}</span>
        </div>
      ))}
    </div>
  );
};

export const Pagination = ({ page, totalPages, onChange }) =>
  totalPages > 1 ? (
    <div className="pagination">
      <button className="btn btn-small btn-light" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {totalPages}
      </span>
      <button className="btn btn-small btn-light" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  ) : null;

  export const Notice = ({ notice }) =>
  notice ? <Alert type={notice.type}>{notice.text}</Alert> : null;