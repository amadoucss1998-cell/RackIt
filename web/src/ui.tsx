// Shared UI pieces, matching the Android app's Components.kt.
import React, { createContext, useId, useContext, useEffect, useRef, useState } from "react";
import { R, useStore } from "./store";
import { Listing } from "./seed";
import { importPhoto, deletePhoto, useImage } from "./photos";
import { setToastHandler, toast } from "./notify";

// ---------- navigation ----------
export type Screen =
  | { name: "tabs" }
  | { name: "listing"; id: string }
  | { name: "sell"; editId?: string }
  | { name: "posted"; id: string }
  | { name: "seller"; id: string }
  | { name: "category"; id: string }
  | { name: "chat"; id: string }
  | { name: "editProfile" }
  | { name: "safety" }
  | { name: "blocked" };

export interface Nav {
  push: (s: Screen) => void;
  pop: () => void;
  replace: (s: Screen) => void;
  goTab: (t: number) => void;
}
export const NavCtx = createContext<Nav>(null as unknown as Nav);
export const useNav = () => useContext(NavCtx);

// ---------- toast ----------
export { toast };
export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => {
    setToastHandler((text) => setMsg({ text, id: Date.now() }));
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  return msg ? <div key={msg.id} className="toast" role="status">{msg.text}</div> : null;
}

// ---------- icons ----------
const ic = (d: string, fill = false) => (p: { size?: number }) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"}
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
export const IconHome = ic("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z", true);
export const IconSearch = ic("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.35-4.35");
export const IconChat = ic("M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8l-4 3V6a1 1 0 0 1 1-1z", true);
export const IconPerson = ic("M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-8 9c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5z", true);
export const IconBack = ic("M19 12H5m6-7-7 7 7 7");
export const IconShare = ic("M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4m0-11-6.8 4");
export const IconSend = ic("M3 20.5 21 12 3 3.5l.01 6.6L15 12 3.01 13.9z", true);
export const IconPlus = ic("M12 5v14M5 12h14");
export const IconEdit = ic("M4 20h4L19 9l-4-4L4 16zM14 6l4 4");
export const IconPin = ic("M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z", true);
export const IconClose = ic("M6 6l12 12M18 6 6 18");
export const IconMore = (p: { size?: number }) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
  </svg>
);

// ---------- brand ----------
export function Backdrop() {
  return <div className="backdrop" aria-hidden="true"><i /><i /><i /></div>;
}

export function StarPath({ cx, cy, outer, inner }: { cx: number; cy: number; outer: number; inner: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  });
  return <polygon points={pts.join(" ")} />;
}

/** White lone star on a flag-blue disc with a red ring (the app logo). */
/** The RackIt logo: a price tag wearing the Liberian flag. */
export function TagLogo({ size = 72, className = "", glow = true }: { size?: number; className?: string; glow?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} role="img" aria-label="RackIt logo">
      <defs>
        <clipPath id={`t${id}`}><path d="M10 50 L32 26 Q34 24 37 24 L84 24 Q90 24 90 30 L90 70 Q90 76 84 76 L37 76 Q34 76 32 74 Z" /></clipPath>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".18" /></linearGradient>
        <radialGradient id={`g${id}`}><stop offset="0" stopColor="#e11d3c" stopOpacity=".4" /><stop offset="1" stopColor="#e11d3c" stopOpacity="0" /></radialGradient>
      </defs>
      {glow && <circle cx="50" cy="50" r="50" fill={`url(#g${id})`} />}
      <g transform="rotate(-18 50 50)">
        <path d="M27 50 C 18 40, 14 22, 22 10" fill="none" stroke="#f4d58d" strokeWidth="2.4" strokeLinecap="round" />
        <g clipPath={`url(#t${id})`}>
          <rect x="0" y="24" width="100" height="52" fill="#fff" />
          <g fill="#bf0a30"><rect x="0" y="24.00" width="100" height="4.73" /><rect x="0" y="33.45" width="100" height="4.73" /><rect x="0" y="42.91" width="100" height="4.73" /><rect x="0" y="52.37" width="100" height="4.73" /><rect x="0" y="61.82" width="100" height="4.73" /><rect x="0" y="71.28" width="100" height="4.73" /></g>
          <rect x="39" y="24" width="24" height="23.6" fill="#002868" />
          <path fill="#fff" d="M51 28.6 L53.5 34.5 L59.6 34.9 L54.9 38.8 L56.4 44.8 L51 41.5 L45.6 44.8 L47.1 38.8 L42.4 34.9 L48.5 34.5 Z" />
          <rect x="0" y="24" width="100" height="52" fill={`url(#s${id})`} />
        </g>
        <path d="M10 50 L32 26 Q34 24 37 24 L84 24 Q90 24 90 30 L90 70 Q90 76 84 76 L37 76 Q34 76 32 74 Z" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="27" cy="50" r="4.6" fill="#0a1534" stroke="#fff" strokeWidth="2" />
      </g>
    </svg>
  );
}
/** kept for older imports */
export const StarLogo = TagLogo;

export function Wordmark({ size = 44 }: { size?: number }) {
  return (
    <span style={{ fontSize: size, fontWeight: 800, lineHeight: 1.05, letterSpacing: -0.5 }}>
      <span style={{ color: "#fff" }}>Rack</span><span style={{ color: "var(--red-light)" }}>It</span>
    </span>
  );
}

export function Flag({ w = 26, h = 15 }: { w?: number; h?: number }) {
  return (
    <span className="flag" style={{ width: w, height: h }} aria-label="Liberian flag" role="img">
      <span className="canton" style={{ width: (h * 5) / 11 }}>
        <svg viewBox="0 0 10 10" width="70%" height="70%"><g fill="#fff"><StarPath cx={5} cy={5.3} outer={4.2} inner={1.7} /></g></svg>
      </span>
    </span>
  );
}

export const Stripes = ({ h = 5, style }: { h?: number; style?: React.CSSProperties }) => <div className="stripes" style={{ height: h, ...style }} />;

// ---------- basic controls ----------
export function GradButton({ children, onClick, disabled, sm, style, className = "" }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean; sm?: boolean; style?: React.CSSProperties; className?: string;
}) {
  return <button className={`btn-grad bouncy ${sm ? "sm" : ""} ${className}`} disabled={disabled} onClick={onClick} style={style}>{children}</button>;
}
export function GhostButton({ children, onClick, size = "", style, color }: {
  children: React.ReactNode; onClick?: () => void; size?: "" | "lg" | "sm"; style?: React.CSSProperties; color?: string;
}) {
  return <button className={`btn-ghost bouncy ${size}`} onClick={onClick} style={{ color, ...style }}>{children}</button>;
}
export function CircleBtn({ children, onClick, label, dark }: { children: React.ReactNode; onClick: () => void; label: string; dark?: boolean }) {
  return <button className={`circle-btn bouncy ${dark ? "dark" : ""}`} onClick={onClick} aria-label={label}>{children}</button>;
}
export function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return <button className={`chip bouncy ${on ? "on" : ""}`} onClick={onClick} aria-pressed={on}>{label}</button>;
}
export function ChipRow({ options, selected, onSelect, pad = true }: { options: string[]; selected: string; onSelect: (s: string) => void; pad?: boolean }) {
  return (
    <div className="chip-row" style={pad ? undefined : { padding: "2px 0" }}>
      {options.map((o) => <Chip key={o} label={o} on={o === selected} onClick={() => onSelect(o)} />)}
    </div>
  );
}
export function ChipFlow({ options, selected, onSelect }: { options: { id: string; label: string }[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <div className="chip-flow">
      {options.map((o) => <Chip key={o.id} label={o.label} on={o.id === selected} onClick={() => onSelect(o.id)} />)}
    </div>
  );
}
export function Segmented({ options, selected, onSelect }: { options: string[]; selected: number; onSelect: (i: number) => void }) {
  const w = 100 / options.length;
  return (
    <div className="seg" role="tablist">
      <span className="ind" style={{ left: `calc(${selected * w}% + ${selected === 0 ? 4 : 0}px)`, width: `calc(${w}% - ${selected === 0 || selected === options.length - 1 ? 4 : 0}px)` }} />
      {options.map((o, i) => (
        <button key={o} role="tab" aria-selected={i === selected} className={i === selected ? "on" : ""} onClick={() => onSelect(i)}>{o}</button>
      ))}
    </div>
  );
}
export function CurrencyToggle() {
  useStore();
  const lrd = R.state.currency === "LRD";
  return (
    <button className="cur bouncy" onClick={() => R.toggleCurrency()} aria-label="Switch currency">
      <span className={lrd ? "on" : ""}>L$</span><span className={!lrd ? "on" : ""}>US$</span>
    </button>
  );
}
export function Switch({ on }: { on: boolean }) {
  return <span className={`sw ${on ? "on" : ""}`} aria-hidden="true"><i /></span>;
}
export function ToggleCard({ emoji, title, subtitle, on, onChange }: { emoji: string; title: string; subtitle: string; on: boolean; onChange: (b: boolean) => void }) {
  return (
    <button className={`glass bouncy row ${on ? "hl" : ""}`} style={{ width: "100%", textAlign: "left", gap: 12 }} onClick={() => onChange(!on)} role="switch" aria-checked={on}>
      <span style={{ fontSize: 26 }}>{emoji}</span>
      <span className="grow"><div className="t-md">{title}</div><div className="small mid">{subtitle}</div></span>
      <Switch on={on} />
    </button>
  );
}

export function Field({ value, onChange, label, placeholder, multiline, type = "text", inputMode, prefix, icon, maxLength, rows }: {
  value: string; onChange: (v: string) => void; label: string; placeholder?: string; multiline?: boolean; type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; prefix?: string; icon?: React.ReactNode; maxLength?: number; rows?: number;
}) {
  const cls = `field ${prefix ? "has-pre" : ""} ${icon ? "has-icon" : ""}`;
  return (
    <label className={cls}>
      {!icon && <span className="lab">{label}</span>}
      {icon && <span className="ico">{icon}</span>}
      {prefix && <span className="pre">{prefix}</span>}
      {multiline
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength} rows={rows ?? 4} aria-label={label} />
        : <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={icon ? label : placeholder} type={type} inputMode={inputMode} maxLength={maxLength} aria-label={label} style={prefix ? { paddingLeft: 16 + prefix.length * 10 + 8 } : undefined} />}
    </label>
  );
}
export const FieldLabel = ({ children }: { children: React.ReactNode }) => <div className="field-label">{children}</div>;
export const ErrorText = ({ error }: { error: string | null }) => (error ? <div className="error" role="alert">⚠️ {error}</div> : null);

export function TopBar({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="topbar">
      <CircleBtn onClick={onBack} label="Back"><IconBack /></CircleBtn>
      <div className="title">{title}</div>
      {right}
    </div>
  );
}
export function SectionHeader({ title, action, onAction }: { title: string; action?: string | null; onAction?: () => void }) {
  return (
    <div className="sec"><h3>{title}</h3>{action && <button className="bouncy" onClick={onAction}>{action}</button>}</div>
  );
}
export function Stagger({ i, children, style }: { i: number; children: React.ReactNode; style?: React.CSSProperties }) {
  return <div className="stagger" style={{ animationDelay: `${Math.min(i, 10) * 60}ms`, ...style }}>{children}</div>;
}
export function EmptyState({ emoji, title, subtitle }: { emoji: string; title: string; subtitle: string }) {
  return (
    <div className="empty">
      <span className="e">{emoji}</span>
      <div className="t-lg" style={{ marginTop: 12, fontSize: 22 }}>{title}</div>
      <div className="mid" style={{ marginTop: 4 }}>{subtitle}</div>
    </div>
  );
}
export function RatingStars({ rating, count }: { rating: number; count: number }) {
  if (count === 0) return <span className="label gold" style={{ fontWeight: 700 }}>✨ New</span>;
  return (
    <span className="row" style={{ gap: 3 }}>
      <span className="gold" style={{ fontWeight: 700 }}>★</span>
      <span className="t-sm">{rating.toFixed(1)}</span>
      <span className="label lo">&nbsp;·&nbsp;{count} reviews</span>
    </span>
  );
}
export function StatusPill({ text, color }: { text: string; color: string }) {
  return <span className="pill" style={{ color: `color-mix(in srgb, ${color} 55%, white)`, background: `color-mix(in srgb, ${color} 22%, transparent)` }}>{text}</span>;
}

const avatarGrads = [["#1d4ed8", "#e11d3c"], ["#e11d3c", "#f59e0b"], ["#38bdf8", "#1d4ed8"], ["#2dd4bf", "#38bdf8"], ["#f59e0b", "#f43f5e"], ["#6366f1", "#2dd4bf"]];
function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
export function Avatar({ name, size = 52, photo, ring }: { name: string; size?: number; photo?: string | null; ring?: boolean }) {
  const url = useImage(photo ?? null);
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
  const g = avatarGrads[hash(name) % avatarGrads.length];
  const inner = (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.34, background: `linear-gradient(135deg, ${g[0]}, ${g[1]})` }}>
      {url ? <img src={url} alt={name} /> : initials}
    </span>
  );
  return ring ? <span className="ring">{inner}</span> : inner;
}

/** Counts up to a money value, like the app. */
export function AnimatedMoney({ usd, className = "", style }: { usd: number; className?: string; style?: React.CSSProperties }) {
  useStore();
  const [v, setV] = useState(0);
  const cur = R.state.currency;
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1400);
      setV(usd * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [usd, cur]);
  return <span className={className} style={style}>{R.money(Math.round(v))}</span>;
}

export function Dialog({ title, children, confirm, onConfirm, onDismiss, confirmDisabled, cancel = "Cancel" }: {
  title: string; children: React.ReactNode; confirm: string; onConfirm: () => void; onDismiss: () => void; confirmDisabled?: boolean; cancel?: string | null;
}) {
  return (
    <div className="dim" onClick={onDismiss}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h4>{title}</h4>
        {children}
        <div className="actions">
          {cancel && <button onClick={onDismiss} className="mid">{cancel}</button>}
          <button onClick={onConfirm} disabled={confirmDisabled} className="redl">{confirm}</button>
        </div>
      </div>
    </div>
  );
}

// ---------- safety: report & options menus ----------
const REPORT_REASONS = ["Scam or fraud", "Stolen item", "Illegal or banned item", "Offensive content", "Harassment", "Spam", "Other"];

/** Lets someone report a listing or a user to the RackIt team. */
export function ReportDialog({ what, onDismiss, onSend }: { what: string; onDismiss: () => void; onSend: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <Dialog title={`Report ${what}`} confirm="Send report" confirmDisabled={!reason} onDismiss={onDismiss}
      onConfirm={() => onSend(note.trim() ? `${reason}: ${note.trim()}` : reason)}>
      <div className="small mid" style={{ marginBottom: 12 }}>Tell us what's wrong. Reports are private.</div>
      <div className="row" style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {REPORT_REASONS.map((r) => <Chip key={r} label={r} on={reason === r} onClick={() => setReason(r)} />)}
      </div>
      <Field value={note} onChange={(v) => setNote(v.slice(0, 300))} label="More details (optional)" multiline rows={2} />
    </Dialog>
  );
}

/** A small list of actions (report, block…) shown from a ⋯ button. */
export function OptionsDialog({ title, onDismiss, children }: { title: string; onDismiss: () => void; children: React.ReactNode }) {
  return (
    <Dialog title={title} confirm="Close" cancel={null} onDismiss={onDismiss} onConfirm={onDismiss}>
      <div className="stack-sm" style={{ display: "flex", flexDirection: "column", gap: 10 }}>{children}</div>
    </Dialog>
  );
}

export function Confetti() {
  const [pieces] = useState(() => Array.from({ length: 110 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.8, dur: 2.2 + Math.random() * 1.6,
    dx: (Math.random() - 0.5) * 160, rot: (Math.random() * 4 - 2) * 360, w: 10 + Math.random() * 12,
    color: ["#1d4ed8", "#e11d3c", "#ffffff", "#7fa2ff", "#ff6b80", "#2dd4bf"][i % 6],
  })));
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} style={{
          left: `${p.left}%`, width: p.w, height: p.w / 2, background: p.color, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`,
          ["--dx" as string]: `${p.dx}px`, ["--rot" as string]: `${p.rot}deg`,
        } as React.CSSProperties} />
      ))}
    </div>
  );
}

// ---------- photos ----------
export function Photo({ src, style, className = "photo", onClick }: { src: string; style?: React.CSSProperties; className?: string; onClick?: () => void }) {
  const url = useImage(src);
  const [loaded, setLoaded] = useState(false);
  if (!url) return <div className={`${className} shimmer`} style={style} />;
  return <img src={url} className={`${className} ${loaded ? "loaded" : "loading"}`} style={style} alt="" onClick={onClick} onLoad={() => setLoaded(true)} />;
}

export function PhotoPickerRow({ photos, max = 8, onChange }: { photos: string[]; max?: number; onChange: (p: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    const added: string[] = [];
    for (const f of Array.from(files).slice(0, max - photos.length)) {
      const ref = await importPhoto(f);
      if (ref) added.push(ref);
    }
    setBusy(false);
    if (!added.length) toast("Couldn't load that photo");
    onChange([...photos, ...added]);
  };
  return (
    <div className="carousel" style={{ padding: "2px 0" }}>
      {photos.map((p) => (
        <div key={p} style={{ position: "relative", width: 92, height: 92, borderRadius: 18, overflow: "hidden" }}>
          <Photo src={p} />
          <button className="bouncy" aria-label="Remove photo" onClick={() => { onChange(photos.filter((x) => x !== p)); deletePhoto(p); }}
            style={{ position: "absolute", top: 4, right: 4, width: 26, height: 26, borderRadius: "50%", background: "rgba(0,0,0,.8)", display: "grid", placeItems: "center" }}>
            <IconClose size={14} />
          </button>
        </div>
      ))}
      {photos.length < max && (
        <button className="bouncy" onClick={() => input.current?.click()}
          style={{ width: 92, height: 92, borderRadius: 18, background: "rgba(255,255,255,.06)", border: "1.5px dashed var(--red-light)", display: "grid", placeItems: "center", textAlign: "center" }}>
          <span><span className="redl" style={{ fontSize: 26, lineHeight: 1 }}>{busy ? "…" : "+"}</span><br /><span className="tiny mid">Add photo</span></span>
        </button>
      )}
      <input ref={input} className="hidden-input" type="file" accept="image/*" multiple onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

/** Returns a function that opens the file picker for one photo. */
export function useSinglePhotoPicker(onPicked: (ref: string) => void): [() => void, React.ReactNode] {
  const input = useRef<HTMLInputElement>(null);
  const el = (
    <input ref={input} className="hidden-input" type="file" accept="image/*" onChange={async (e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      const ref = await importPhoto(f, 800);
      if (ref) onPicked(ref); else toast("Couldn't load that photo");
    }} />
  );
  return [() => input.current?.click(), el];
}

// ---------- listings ----------
export function EmojiArt({ emoji, color, style }: { emoji: string; color: string; style?: React.CSSProperties }) {
  return (
    <div className="emoji-art" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${color} 85%, white), color-mix(in srgb, ${color} 45%, #040a1e))`, ...style }}>
      <span>{emoji}</span>
    </div>
  );
}
export function ListingImage({ l, index = 0, style }: { l: Listing; index?: number; style?: React.CSSProperties }) {
  if (l.photos.length) return <Photo src={l.photos[Math.min(index, l.photos.length - 1)]} style={style} />;
  const c = R.category(l.categoryId);
  return <EmojiArt emoji={l.emoji ?? c.emoji} color={c.color} style={style} />;
}
export function HeartButton({ id, big }: { id: string; big?: boolean }) {
  useStore();
  const fav = R.isFavorite(id);
  const [beat, setBeat] = useState(0);
  return (
    <button key={beat} className={`heart bouncy ${big ? "big" : ""} ${beat ? "beat" : ""}`} aria-label={fav ? "Remove from saved" : "Save"}
      onClick={(e) => { e.stopPropagation(); R.toggleFavorite(id); setBeat(Date.now()); }}>
      <span style={{ color: fav ? "var(--red)" : "#fff" }}>{fav ? "♥" : "♡"}</span>
    </button>
  );
}
export function ListingCard({ l, style }: { l: Listing; style?: React.CSSProperties }) {
  const nav = useNav();
  return (
    <div className="lcard bouncy" style={style} onClick={() => nav.push({ name: "listing", id: l.id })} role="link" tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && nav.push({ name: "listing", id: l.id })}>
      <div className="img">
        <ListingImage l={l} />
        {Date.now() - l.createdAt < 86400000 && l.status !== "Sold" && <span className="overlay-tl just">Just listed</span>}
        {l.sellerId !== R.myId && <span className="overlay-tr"><HeartButton id={l.id} /></span>}
        {l.photos.length > 1 && <span className="overlay-br dark-pill">{l.photos.length} 📷</span>}
        {l.delivery && <span className="overlay-bl dark-pill">🚚</span>}
        {l.status === "Sold" && <div className="sold-cover"><span className="sold-stamp">SOLD</span></div>}
      </div>
      <div className="body">
        <div className="row" style={{ gap: 6 }}><span className="price clamp1">{R.money(l.price)}</span>{l.negotiable && <span className="neg">Neg.</span>}</div>
        <div className="title clamp1">{l.title}</div>
        <div className="meta clamp1">{l.condition} · {l.area} · {R.timeAgo(l.createdAt)}</div>
      </div>
    </div>
  );
}
export function ListingGrid({ list }: { list: Listing[] }) {
  return (
    <div className="grid2">
      {list.map((l, i) => <Stagger key={l.id} i={i}><ListingCard l={l} /></Stagger>)}
    </div>
  );
}
export function ListingCarousel({ list }: { list: Listing[] }) {
  return (
    <div className="carousel">
      {list.map((l, i) => <Stagger key={l.id} i={i}><ListingCard l={l} /></Stagger>)}
    </div>
  );
}

// ---------- misc ----------
export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

// ---------- security question (sign-up, forgot password, profile) ----------
export function SecurityQuestionPicker({ question, answer, onQuestion, onAnswer }: { question: string; answer: string; onQuestion: (q: string) => void; onAnswer: (a: string) => void }) {
  return (
    <>
      <FieldLabel>Security question (to reset a forgotten password)</FieldLabel>
      <div className="chip-flow">{R.securityQuestions.map((q) => <Chip key={q} label={q} on={question === q} onClick={() => onQuestion(q)} />)}</div>
      {question && <Field value={answer} onChange={(v) => onAnswer(v.slice(0, 100))} label="Your answer" placeholder="Only you should know this" />}
    </>
  );
}

