import { R, useStore } from "../store";
import { categories } from "../seed";
import { Avatar, CurrencyToggle, Flag, IconSearch, ListingCarousel, ListingGrid, SectionHeader, Stagger, Stripes, TagLogo, greeting, useNav } from "../ui";
import Hero3D from "../Hero3D";
import { useEffect, useState } from "react";
import { enablePush, getPrefs, needsHomeScreen, pushSupported } from "../push";
import { toast } from "../notify";

const NOTIF_DISMISS = "rackit_notif_card_dismissed";

/** Invites people to switch on alerts for new messages and new listings. Hidden once on, or after "Not now". */
function NotifyCard() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!pushSupported() || localStorage.getItem(NOTIF_DISMISS) || Notification.permission === "denied") return;
    getPrefs().then((p) => { if (alive && !p.on) setShow(true); }).catch(() => alive && setShow(true));
    return () => { alive = false; };
  }, []);
  if (!show) return null;
  const iphone = needsHomeScreen();
  const turnOn = async () => {
    setBusy(true);
    const err = await enablePush();
    setBusy(false);
    if (err) return toast(err);
    setShow(false);
    toast("Notifications are on 🔔");
  };
  const later = () => { localStorage.setItem(NOTIF_DISMISS, "1"); setShow(false); };
  return (
    <div className="pad">
      <div className="glass" style={{ padding: 16, borderRadius: 22, display: "flex", gap: 14, alignItems: "flex-start" }}>
        <span style={{ fontSize: 30, lineHeight: 1 }} aria-hidden="true">🔔</span>
        <div className="grow">
          <div className="t-sm" style={{ fontWeight: 700 }}>Never miss a buyer</div>
          <div className="small mid" style={{ marginTop: 4 }}>
            {iphone
              ? "On iPhone: tap Share, then “Add to Home Screen”, open RackIt from there and turn on notifications."
              : "Get an alert when someone messages you or a new item is posted."}
          </div>
          <div className="row" style={{ gap: 10, marginTop: 12 }}>
            {!iphone && <button className="btn-grad sm bouncy" disabled={busy} onClick={turnOn}>{busy ? "Turning on…" : "Turn on notifications"}</button>}
            <button className="btn-ghost sm bouncy" onClick={later}>Not now</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomeTab({ onTab }: { onTab: (t: number) => void }) {
  useStore();
  const nav = useNav();
  const user = R.currentUser;
  const fresh = R.freshToday();
  const near = R.nearMe();
  const deals = R.deals();
  const all = R.activeListings().filter((l) => l.sellerId !== R.myId);
  // with only a few items, the themed rows would repeat the same things: show one clean grid instead
  const rich = all.length >= 6;
  return (
    <div className="scroll tabpad" style={{ paddingTop: 12 }}>
      <div className="stack">
        <div className="pad row" style={{ gap: 10 }}>
          <div className="grow">
            <div className="row" style={{ gap: 8 }}><Flag /><span className="mid">{greeting()},</span></div>
            <div className="h2" style={{ fontSize: 28 }}>{user?.name.split(" ")[0]} 👋🏾</div>
            <div className="label lo">📍 {user?.area}, {user?.county}</div>
          </div>
          <CurrencyToggle />
          <button className="bouncy" onClick={() => onTab(3)} aria-label="Profile"><Avatar name={user?.name ?? "?"} size={46} photo={user?.photo} /></button>
        </div>

        <NotifyCard />

        <div className="pad">
          <div className="hero">
            <div className="three"><Hero3D /></div>
            <div className="scrim" />
            <Stripes style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 3 }} />
            <div className="content">
              <div>
                <div style={{ fontSize: 25, lineHeight: "30px", fontWeight: 700, textShadow: "0 2px 6px rgba(0,0,0,.6)" }}>Got stuff you<br />no longer use?</div>
                <div style={{ marginTop: 6, color: "rgba(255,255,255,.9)" }}>Turn it into cash today.</div>
              </div>
              <div><button className="btn-red bouncy" onClick={() => nav.push({ name: "sell" })}>📸&nbsp; Sell now</button></div>
            </div>
          </div>
        </div>

        <div className="pad">
          <button className="bouncy row" onClick={() => onTab(1)}
            style={{ width: "100%", height: 54, borderRadius: 18, background: "rgba(255,255,255,.08)", border: "1px solid var(--stroke)", padding: "0 16px", gap: 10 }}>
            <span className="mid"><IconSearch /></span><span className="lo">Search phones, sofas, cars…</span>
          </button>
        </div>

        <div className="carousel" style={{ gap: 14 }}>
          {categories.map((c, i) => (
            <Stagger key={c.id} i={i} style={{ width: 72 }}>
              <button className="bouncy center" style={{ width: 72 }} onClick={() => nav.push({ name: "category", id: c.id })}>
                <span style={{ width: 62, height: 62, margin: "0 auto", borderRadius: 22, display: "grid", placeItems: "center", fontSize: 28,
                  background: `linear-gradient(135deg, ${c.color}, color-mix(in srgb, ${c.color} 50%, #040a1e))` }}>{c.emoji}</span>
                <span className="tiny clamp1" style={{ display: "block", marginTop: 6 }}>{c.name}</span>
              </button>
            </Stagger>
          ))}
        </div>

        {rich && fresh.length > 0 && (<>
          <div className="pad"><SectionHeader title="🔥 Fresh today" action="See all" onAction={() => onTab(1)} /></div>
          <ListingCarousel list={fresh} />
        </>)}
        {rich && near.length > 0 && (<>
          <div className="pad"><SectionHeader title={`📍 Near you in ${user?.county ?? "Liberia"}`} /></div>
          <ListingGrid list={near.slice(0, 4)} />
        </>)}
        {rich && deals.length > 0 && (<>
          <div className="pad"><SectionHeader title={`💸 Deals under ${R.money(50)}`} /></div>
          <ListingCarousel list={deals} />
        </>)}

        <div className="pad">
          <button className="glass hl bouncy row" style={{ width: "100%", textAlign: "left", gap: 12 }} onClick={() => nav.push({ name: "safety" })}>
            <span style={{ fontSize: 30 }}>🛡️</span>
            <span className="grow"><div className="t-md">Trade safely</div><div className="small mid">Meet in busy public places, check the item before you pay, never send money first.</div></span>
            <span className="mid" style={{ fontSize: 24 }}>›</span>
          </button>
        </div>

        <div className="pad"><SectionHeader title={rich ? `🛍️ Everything for sale (${all.length})` : "🔥 Latest on RackIt"} /></div>
        <ListingGrid list={all} />
        {!rich && (
          <div className="pad">
            <button className="glass hl bouncy row" style={{ width: "100%", textAlign: "left", gap: 14 }} onClick={() => nav.push({ name: "sell" })}>
              <TagLogo size={56} glow={false} />
              <span className="grow"><div className="t-md">Be one of the first sellers</div><div className="small mid">RackIt is new in Liberia. Post your items now and get seen first.</div></span>
              <span className="mid" style={{ fontSize: 24 }}>›</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
