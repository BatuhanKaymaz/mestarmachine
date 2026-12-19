"use client";

export const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="head"><h1>{title}</h1>{children}</div>
);

export const Table = ({ cols, children }: { cols: string[]; children: React.ReactNode }) => (
  <div className="box flush">
    <table>
      <thead><tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

export const Message = ({ error, info }: { error?: string; info?: string }) =>
  error || info ? <p className={`f ${error ? "error" : "ok"}`} role="status">{error || info}</p> : null;

export const Status = ({ published }: { published: boolean }) => (
  <span className={`tag ${published ? "ok" : "muted"}`}>{published ? "Yayında" : "Taslak"}</span>
);

export function Field({ label, value, onChange, rows, ...rest }: { label: string; value?: string; onChange?: (v: string) => void; rows?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="f">
      {label}
      {rows
        ? <textarea rows={rows} value={value} onChange={(e) => onChange?.(e.target.value)} />
        : <input value={value} onChange={onChange && ((e) => onChange(e.target.value))} {...rest} />}
    </label>
  );
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "İşlem başarısız.");
