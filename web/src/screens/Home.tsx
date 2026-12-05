import { R, useStore } from "../store";
import { categories } from "../seed";
import { Avatar, CurrencyToggle, Flag, IconSearch, ListingCarousel, ListingGrid, SectionHeader, Stagger, Stripes, TagLogo, greeting, useNav } from "../ui";
import Hero3D from "../Hero3D";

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
