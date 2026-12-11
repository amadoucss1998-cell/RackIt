import { useEffect, useMemo, useRef, useState } from "react";
import { R, useStore } from "./store";
import { counties } from "./seed";
import {
  Avatar, Backdrop, Chip, ErrorText, Field, FieldLabel, Flag, GhostButton, GradButton, IconChat, IconHome, IconPerson, IconSearch,
  Nav, NavCtx, Screen, Stagger, StarLogo, ToastHost, TopBar, Wordmark, toast, useNav, useSinglePhotoPicker, SecurityQuestionPicker,
} from "./ui";
import Hero3D from "./Hero3D";
import { listenPush, syncPush } from "./push";
import { HomeTab } from "./screens/Home";
import { SearchTab, CategoryScreen } from "./screens/Search";
import { ListingDetailScreen } from "./screens/Listing";
import { SellerProfileScreen } from "./screens/Seller";
import { SellScreen, PostedScreen } from "./screens/Sell";
import { MessagesTab, ChatScreen } from "./screens/Chat";
import { ProfileTab, EditProfileScreen, SafetyScreen, BlockedScreen } from "./screens/Profile";

function NotConnected() {
  return (
    <div className="col" style={{ padding: 32, gap: 16, justifyContent: "center", minHeight: "100%", textAlign: "center" }}>
      <div style={{ fontSize: 56 }}>🔌</div>
      <h2 className="t-lg">RackIt is almost live</h2>
      <p className="mid">The database isn't connected yet. Add <b>VITE_SUPABASE_URL</b> and <b>VITE_SUPABASE_ANON_KEY</b> in Vercel → Settings → Environment Variables, then redeploy.</p>
    </div>
  );
}

export default function App() {
  useStore();
  if (!R.cloud) return <div className="shell"><div className="screen"><NotConnected /></div></div>;
  const [splashDone, setSplashDone] = useState(false);
  const user = R.currentUser;
  const key = !splashDone || !R.ready ? "splash" : !R.state.onboarded ? "onboarding" : !user ? "auth" : "main:" + user.id;
  return (
    <div className="shell">
      <div key={key} className="screen fade-in">
        {key === "splash" && <Splash onDone={() => setSplashDone(true)} />}
        {key === "onboarding" && <Onboarding onDone={() => R.finishOnboarding()} />}
        {key === "auth" && <AuthFlow />}
        {key.startsWith("main:") && <MainFlow />}
      </div>
      <ToastHost />
    </div>
  );
}

// ======================= Splash =======================
function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2300);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="screen" style={{ display: "grid", placeItems: "center" }}>
      <Backdrop />
      <div style={{ position: "relative", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <StarLogo size={150} className="splash-star" />
        <div className="splash-text" style={{ marginTop: 18, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Wordmark size={52} />
          <div style={{ height: 8 }} />
          <Flag w={66} h={36} />
          <div style={{ height: 10 }} />
          <div className="t-md mid">Buy & sell anything in Liberia 🇱🇷</div>
        </div>
      </div>
    </div>
  );
}

// ======================= Onboarding =======================
const pages = [
  { art: "3d", title: "Sell what you\ndon't need", body: "Snap a photo, set your price and post in under a minute. It's free." },
  { art: "🛍️", title: "Buy for less,\nright near you", body: "Phones, furniture, cars, clothes and more from people in your county." },
  { art: "🤝🏾", title: "Chat, meet,\ndeal safely", body: "Chat in the app, make offers, check seller reviews and meet in busy public places." },
];
function Onboarding({ onDone }: { onDone: () => void }) {
  const pager = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;
  const onScroll = () => {
    const el = pager.current;
    if (el) setPage(Math.round(el.scrollLeft / el.clientWidth));
  };
  const next = () => {
    if (last) return onDone();
    pager.current?.scrollTo({ left: (page + 1) * pager.current.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="screen">
      <Backdrop />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%", padding: 24 }}>
        <div className="row">
          <StarLogo size={32} />
          <span style={{ marginLeft: 6 }} className="grow"><Wordmark size={22} /></span>
          <button className="mid bouncy" style={{ padding: 8 }} onClick={onDone}>Skip</button>
        </div>
        <div className="pager" ref={pager} onScroll={onScroll} style={{ flex: 1 }}>
          {pages.map((p, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 4px" }}>
              <div style={{ width: "100%", height: 320, display: "grid", placeItems: "center" }}>
                {p.art === "3d" ? <Hero3D scale={1} /> : <FloatingArt emoji={p.art} />}
              </div>
              <h1 style={{ fontSize: 34, lineHeight: "40px", fontWeight: 800, margin: "12px 0 0", whiteSpace: "pre-line" }}>{p.title}</h1>
              <p className="body-l mid" style={{ margin: "14px 8px 0" }}>{p.body}</p>
            </div>
          ))}
        </div>
        <div className="dots odots" style={{ padding: "18px 0" }}>{pages.map((_, i) => <i key={i} className={i === page ? "on" : ""} />)}</div>
        <GradButton onClick={next}>{last ? "Get started" : "Next"}</GradButton>
      </div>
    </div>
  );
}
function FloatingArt({ emoji }: { emoji: string }) {
  return (
    <div style={{ position: "relative", width: 250, height: 250, display: "grid", placeItems: "center" }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", padding: 3, background: "conic-gradient(#1d4ed8, #e11d3c, #fff, #1d4ed8)", animation: "spin 14s linear infinite" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "var(--ink)" }} />
      </div>
      <div style={{ position: "absolute", width: 210, height: 210, borderRadius: "50%", background: "radial-gradient(circle, rgba(225,29,60,.35), transparent 70%)" }} />
      <span className="empty" style={{ padding: 0 }}><span className="e" style={{ fontSize: 110 }}>{emoji}</span></span>
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
    </div>
  );
}

// ======================= Auth =======================
function AuthFlow() {
  const [screen, setScreen] = useState<"welcome" | "login" | "signup" | "forgot">("welcome");
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const go = (s: typeof screen) => { setDir(s === "welcome" ? "back" : "fwd"); setScreen(s); };
  useEffect(() => {
    if (screen === "welcome") return;
    history.pushState({ auth: true }, "");
    const onPop = () => go("welcome");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [screen]);
  return (
    <div key={screen} className={`screen enter-${dir}`}>
      {screen === "welcome" && <Welcome onSignUp={() => go("signup")} onLogin={() => go("login")} />}
      {screen === "login" && <Login onBack={() => history.back()} onForgot={() => go("forgot")} />}
      {screen === "forgot" && <ForgotPassword onBack={() => history.back()} />}
      {screen === "signup" && <SignUp onBack={() => history.back()} onLogin={() => go("login")} />}
    </div>
  );
}

function Welcome({ onSignUp, onLogin }: { onSignUp: () => void; onLogin: () => void }) {
  return (
    <>
      <Backdrop />
      <div className="scroll" style={{ padding: 24 }}>
        <div style={{ height: 300 }}><Hero3D scale={0.95} /></div>
        <Stagger i={0}>
          <div className="row" style={{ gap: 12 }}><Wordmark size={44} /><Flag w={54} h={30} /></div>
          <p className="body-l mid" style={{ margin: "6px 0 0" }}>Liberia's marketplace for second-hand stuff. Sell fast, buy smart.</p>
        </Stagger>
        <div style={{ height: 20 }} />
        <Stagger i={1}>
          <div className="row" style={{ gap: 10 }}>
            {[["🆓", "Free to post"], ["💬", "In-app chat"], ["🛡️", "Safety first"]].map(([e, t]) => (
              <div key={t} className="grow center" style={{ borderRadius: 18, background: "rgba(255,255,255,.08)", padding: "12px 0" }}>
                <div style={{ fontSize: 22 }}>{e}</div><div className="label">{t}</div>
              </div>
            ))}
          </div>
        </Stagger>
        <div style={{ height: 24 }} />
        <Stagger i={2}><GradButton onClick={onSignUp} style={{ width: "100%" }}>Create free account</GradButton></Stagger>
        <div style={{ height: 12 }} />
        <Stagger i={3}><GhostButton size="lg" onClick={onLogin} style={{ width: "100%" }}>I already have an account</GhostButton></Stagger>
      </div>
    </>
  );
}

const phoneFilter = (v: string) => v.replace(/[^\d+]/g, "").slice(0, 15);

function Login({ onBack, onForgot }: { onBack: () => void; onForgot: () => void }) {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Backdrop />
      <div className="scroll">
        <TopBar title="" onBack={onBack} />
        <div className="pad stack-sm">
          <StarLogo size={72} />
          <h1 className="h1" style={{ fontSize: 32 }}>Welcome back 👋🏾</h1>
          <div className="mid">Log in with your phone number and password.</div>
          <Field value={phone} onChange={(v) => { setPhone(phoneFilter(v)); setError(null); }} label="Phone number" placeholder="0770 123 456" type="tel" inputMode="tel" />
          <Field value={pin} onChange={(v) => { setPin(v); setError(null); }} label="Password" type="password" />
          <ErrorText error={error} />
          <GradButton disabled={phone.length < 7 || pin.length < 1} style={{ width: "100%" }} onClick={async () => setError(await R.login(phone, pin))}>Log in</GradButton>
          <div className="center"><button className="redl bouncy" style={{ fontWeight: 700, padding: 8 }} onClick={onForgot}>Forgot password?</button></div>
        </div>
      </div>
    </>
  );
}

function SignUp({ onBack, onLogin }: { onBack: () => void; onLogin: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [county, setCounty] = useState("Montserrado");
  const [area, setArea] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pick, pickerEl] = useSinglePhotoPicker(setPhoto);
  const submit = async () => {
    const err = !name.trim() ? "Please enter your name"
      : phone.replace(/\D/g, "").length < 7 ? "Please enter a valid phone number"
        : pin.length < 8 ? "Password must be at least 8 characters"
          : pin !== pin2 ? "The two passwords don't match"
            : !question ? "Please choose a security question"
              : answer.trim().length < 2 ? "Please answer your security question" : null;
    setError(err ?? (await R.signUp(name, phone, pin, county, area, photo, question, answer)));
  };
  return (
    <>
      <Backdrop />
      <div className="scroll">
        <TopBar title="Create account" onBack={onBack} />
        <div className="pad stack-sm" style={{ paddingBottom: 24 }}>
          <div className="row" style={{ gap: 16 }}>
            <button className="bouncy" style={{ position: "relative" }} onClick={pick} aria-label="Add profile photo">
              <Avatar name={name || "+"} size={84} photo={photo} ring />
              <span style={{ position: "absolute", right: 0, bottom: 0, width: 28, height: 28, borderRadius: "50%", background: "var(--red)", display: "grid", placeItems: "center", fontSize: 18 }}>+</span>
            </button>
            <div><div className="t-md">Profile photo</div><div className="small mid">Buyers trust sellers with a photo</div></div>
            {pickerEl}
          </div>
          <Field value={name} onChange={(v) => { setName(v.slice(0, 40)); setError(null); }} label="Full name" placeholder="e.g. Musu Kollie" />
          <Field value={phone} onChange={(v) => { setPhone(phoneFilter(v)); setError(null); }} label="Phone number" placeholder="0770 123 456" type="tel" inputMode="tel" />
          <Field value={pin} onChange={(v) => { setPin(v); setError(null); }} label="Create a password (8+ characters)" type="password" />
          <Field value={pin2} onChange={(v) => { setPin2(v); setError(null); }} label="Confirm password" type="password" />
          <FieldLabel>Your county</FieldLabel>
          <div className="chip-flow">{counties.map((c) => <Chip key={c} label={c} on={county === c} onClick={() => setCounty(c)} />)}</div>
          <Field value={area} onChange={(v) => setArea(v.slice(0, 40))} label="Town / community" placeholder="e.g. Sinkor, Paynesville, Kakata" />
          <SecurityQuestionPicker question={question} answer={answer} onQuestion={(q) => { setQuestion(q); setError(null); }} onAnswer={(a) => { setAnswer(a); setError(null); }} />
          <ErrorText error={error} />
          <GradButton style={{ width: "100%" }} onClick={submit}>Create account</GradButton>
          <div className="small lo">By signing up you agree to trade honestly and meet buyers safely.</div>
          <div className="center"><span className="mid">Have an account? </span><button className="redl bouncy" style={{ fontWeight: 700 }} onClick={onLogin}>Log in</button></div>
        </div>
      </div>
    </>
  );
}

function ForgotPassword({ onBack }: { onBack: () => void }) {
  const [phone, setPhone] = useState("");
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const findQuestion = async () => {
    setBusy(true);
    const [q, err] = await R.recoveryQuestion(phone);
    setBusy(false);
    setError(err);
    setQuestion(q);
  };
  const reset = async () => {
    const err = answer.trim().length < 2 ? "Please type your answer"
      : pw.length < 8 ? "Password must be at least 8 characters"
        : pw !== pw2 ? "The two passwords don't match" : null;
    if (err) return setError(err);
    setBusy(true);
    const e = await R.resetPassword(phone, answer, pw);
    setBusy(false);
    setError(e);
    if (!e) toast("Password changed. Welcome back!");
  };
  return (
    <>
      <Backdrop />
      <div className="scroll">
        <TopBar title="" onBack={onBack} />
        <div className="pad stack-sm">
          <div style={{ fontSize: 56 }}>🔑</div>
          <h1 className="h1" style={{ fontSize: 32 }}>Forgot password?</h1>
          {!question ? (
            <>
              <div className="mid">Enter the phone number you signed up with.</div>
              <Field value={phone} onChange={(v) => { setPhone(phoneFilter(v)); setError(null); }} label="Phone number" placeholder="0770 123 456" type="tel" inputMode="tel" />
              <ErrorText error={error} />
              <GradButton disabled={busy || phone.replace(/\D/g, "").length < 7} style={{ width: "100%" }} onClick={findQuestion}>{busy ? "Checking…" : "Next"}</GradButton>
            </>
          ) : (
            <>
              <div className="mid">Answer your security question, then choose a new password.</div>
              <div className="glass" style={{ padding: 14, fontWeight: 700 }}>{question}</div>
              <Field value={answer} onChange={(v) => { setAnswer(v.slice(0, 100)); setError(null); }} label="Your answer" />
              <Field value={pw} onChange={(v) => { setPw(v); setError(null); }} label="New password (8+ characters)" type="password" />
              <Field value={pw2} onChange={(v) => { setPw2(v); setError(null); }} label="Confirm new password" type="password" />
              <ErrorText error={error} />
              <GradButton disabled={busy} style={{ width: "100%" }} onClick={reset}>{busy ? "Saving…" : "Reset password"}</GradButton>
              <div className="center"><button className="lo bouncy" style={{ padding: 8 }} onClick={() => { setQuestion(null); setError(null); }}>Use a different number</button></div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ======================= Main =======================
function MainFlow() {
  const [stack, setStack] = useState<Screen[]>([{ name: "tabs" }]);
  const [tab, setTab] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const stackRef = useRef(stack);
  stackRef.current = stack;

  // Android-style back: the browser/phone back button pops screens, then returns to the Home tab.
  useEffect(() => {
    history.replaceState({ depth: 0 }, "");
    const onPop = () => {
      if (stackRef.current.length > 1) {
        setDir("back");
        setStack((s) => s.slice(0, -1));
      } else {
        setTab(0);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const nav: Nav = useMemo(() => ({
    push: (s) => { setDir("fwd"); setStack((st) => [...st, s]); history.pushState({}, ""); },
    pop: () => { if (stackRef.current.length > 1) history.back(); },
    replace: (s) => { setDir("fwd"); setStack((st) => [...st.slice(0, -1), s]); },
    goTab: (t) => {
      const extra = stackRef.current.length - 1;
      setDir("back");
      setStack([{ name: "tabs" }]);
      setTab(t);
      if (extra > 0) history.go(-extra);
    },
  }), []);

  // Notifications: open the chat or listing a notification points to (/chat/<id>, /listing/<id>).
  useEffect(() => {
    const open = (url: string) => {
      const m = url.match(/^\/(chat|listing)\/([0-9a-f-]{36})/i);
      if (!m) return;
      nav.push(m[1] === "chat" ? { name: "chat", id: m[2] } : { name: "listing", id: m[2] });
    };
    if (/^\/(chat|listing)\//.test(location.pathname)) {
      const url = location.pathname;
      history.replaceState({ depth: 0 }, "", "/");
      setTimeout(() => open(url), 50);
    }
    syncPush();
    return listenPush(open);
  }, [nav]);

  const top = stack[stack.length - 1];
  return (
    <NavCtx.Provider value={nav}>
      <div key={stack.length + top.name + ("id" in top ? top.id : "") + ("editId" in top ? top.editId ?? "" : "")} className={`screen enter-${dir}`}>
        {top.name === "tabs" && <Tabs tab={tab} setTab={setTab} />}
        {top.name === "listing" && <ListingDetailScreen id={top.id} />}
        {top.name === "sell" && <SellScreen editId={top.editId} />}
        {top.name === "posted" && <PostedScreen id={top.id} />}
        {top.name === "seller" && <SellerProfileScreen id={top.id} />}
        {top.name === "category" && <CategoryScreen id={top.id} />}
        {top.name === "chat" && <ChatScreen id={top.id} />}
        {top.name === "editProfile" && <EditProfileScreen />}
        {top.name === "safety" && <SafetyScreen />}
        {top.name === "blocked" && <BlockedScreen />}
      </div>
    </NavCtx.Provider>
  );
}

function Tabs({ tab, setTab }: { tab: number; setTab: (t: number) => void }) {
  useStore();
  const unread = R.totalUnread();
  const entries = [
    { label: "Home", Icon: IconHome, badge: 0 },
    { label: "Search", Icon: IconSearch, badge: 0 },
    { label: "Chats", Icon: IconChat, badge: unread },
    { label: "Profile", Icon: IconPerson, badge: 0 },
  ];
  return (
    <>
      <Backdrop />
      <div key={tab} className="screen fade-in" style={{ background: "transparent" }}>
        {tab === 0 && <HomeTab onTab={setTab} />}
        {tab === 1 && <SearchTab />}
        {tab === 2 && <MessagesTab />}
        {tab === 3 && <ProfileTab />}
      </div>
      <BottomNav entries={entries} selected={tab} onSelect={setTab} />
    </>
  );
}

function BottomNav({ entries, selected, onSelect }: { entries: { label: string; Icon: (p: { size?: number }) => JSX.Element; badge: number }[]; selected: number; onSelect: (i: number) => void }) {
  const NavCtxNav = useNav();
  return (
    <nav className="nav" aria-label="Main">
      {entries.map((e, i) => (
        <span key={e.label} style={{ display: "contents" }}>
          {i === 2 && (
            <button className="center-btn bouncy" aria-label="Sell an item" onClick={() => NavCtxNav.push({ name: "sell" })}>
              <span className="pulse" /><span className="core">+</span>
            </button>
          )}
          <button className={`nav-item bouncy ${selected === i ? "on" : ""}`} onClick={() => onSelect(i)} aria-current={selected === i ? "page" : undefined}>
            <span className="pillbg"><e.Icon size={21} />{e.badge > 0 && <span className="badge">{e.badge > 9 ? "9+" : e.badge}</span>}</span>
            {e.label}
          </button>
        </span>
      ))}
    </nav>
  );
}
