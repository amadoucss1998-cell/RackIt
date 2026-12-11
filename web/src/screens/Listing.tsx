import { useEffect, useRef, useState } from "react";
import { R, useStore } from "../store";
import { Listing } from "../seed";
import {
  AnimatedMoney, Avatar, Backdrop, Chip, CircleBtn, Dialog, Field, GhostButton, GradButton, HeartButton, IconBack, IconMore, IconShare,
  ListingCarousel, ListingImage, OptionsDialog, RatingStars, ReportDialog, SectionHeader, StatusPill, toast, useNav,
} from "../ui";

export function ListingDetailScreen({ id }: { id: string }) {
  useStore();
  const nav = useNav();
  const l = R.listing(id);
  const [page, setPage] = useState(0);
  const [offerOpen, setOfferOpen] = useState(false);
  const [safety, setSafety] = useState<null | "menu" | "report">(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [full, setFull] = useState<number | null>(null);
  const [ask, setAsk] = useState("Hi, I'm interested. When can we meet?");
  const pager = useRef<HTMLDivElement>(null);

  useEffect(() => { R.addView(id); }, [id]);

  if (!l) {
    return (<><TopBarSimple onBack={nav.pop} /><div className="empty"><span className="e">🔎</span><div className="t-lg">Not available</div><div className="mid">This item was removed.</div></div></>);
  }
  const cat = R.category(l.categoryId);
  const mine = l.sellerId === R.myId;
  const seller = R.seller(l.sellerId);
  const [rating, count] = R.sellerRating(l.sellerId);
  const pages = Math.max(1, l.photos.length);

  const share = async () => {
    const text = `Check out "${l.title}" for ${R.money(l.price)} on RackIt 🇱🇷 (${l.area}, ${l.county})`;
    try {
      if (navigator.share) await navigator.share({ title: l.title, text, url: location.origin });
      else { await navigator.clipboard.writeText(`${text} ${location.origin}`); toast("Link copied"); }
    } catch { /* cancelled */ }
  };

  return (
    <>
      <Backdrop />
      <div className="scroll" style={{ paddingBottom: 24 }}>
        <div style={{ position: "relative", height: 390 }}>
          <div className="pager" ref={pager} onScroll={() => { const el = pager.current; if (el) setPage(Math.round(el.scrollLeft / el.clientWidth)); }}>
            {Array.from({ length: pages }, (_, i) => (
              <div key={i} onClick={() => l.photos.length && setFull(i)} style={{ height: 390 }}><ListingImage l={l} index={i} /></div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 110, background: "linear-gradient(rgba(0,0,0,.6), transparent)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 90, background: "linear-gradient(transparent, var(--ink))", pointerEvents: "none" }} />
          <div className="row" style={{ position: "absolute", left: 14, right: 14, top: 14, gap: 10 }}>
            <CircleBtn label="Back" onClick={nav.pop} dark><IconBack /></CircleBtn>
            <span className="grow" />
            <CircleBtn label="Share" onClick={share} dark><IconShare size={20} /></CircleBtn>
            {!mine && <HeartButton id={l.id} big />}
            {!mine && <CircleBtn label="More options" onClick={() => setSafety("menu")} dark><IconMore /></CircleBtn>}
          </div>
          {pages > 1 && <div className="dots" style={{ position: "absolute", left: 0, right: 0, bottom: 14 }}>{Array.from({ length: pages }, (_, i) => <i key={i} className={i === page ? "on" : ""} />)}</div>}
          {l.status === "Sold" && <span className="sold-stamp" style={{ position: "absolute", left: 16, bottom: 16, transform: "none", fontSize: 18 }}>SOLD</span>}
        </div>

        <div className="stack">
          <div className="pad">
            <div className="row" style={{ gap: 10 }}>
              <AnimatedMoney usd={l.price} className="mint" style={{ fontSize: 32, fontWeight: 800 }} />
              {l.negotiable && <StatusPill text="Negotiable" color="#38bdf8" />}
            </div>
            {R.state.currency === "LRD" && <div className="label lo">≈ US${l.price}</div>}
            <h1 className="h3" style={{ marginTop: 6, fontSize: 24 }}>{l.title}</h1>
            <div className="spec-grid">
              <div className="spec"><div className="e">✨</div><div className="v">{l.condition}</div><div className="k">Condition</div></div>
              <div className="spec"><div className="e">{cat.emoji}</div><div className="v clamp1">{cat.name.split(" ")[0]}</div><div className="k">Category</div></div>
              <div className="spec"><div className="e">{l.delivery ? "🚚" : "🤝"}</div><div className="v">{l.delivery ? "Delivery" : "Pickup"}</div><div className="k">Handover</div></div>
              <div className="spec"><div className="e">{l.negotiable ? "💬" : "🔒"}</div><div className="v">{l.negotiable ? "Open" : "Fixed"}</div><div className="k">Price</div></div>
            </div>
            <div className="label lo" style={{ marginTop: 10 }}>📍 {l.area}, {l.county} · 🕘 {R.timeAgo(l.createdAt)} · 👁 {l.views} · ❤️ {R.favoriteCount(l.id)}</div>
          </div>

          {!mine && l.status === "Active" && (
            <div className="pad">
              <div className="ask">
                <div className="row" style={{ gap: 10 }}>
                  <Avatar name={seller?.name ?? "?"} size={32} photo={seller?.photo} />
                  <div className="t-md grow">Send {seller?.name.split(" ")[0] ?? "the seller"} a message</div>
                </div>
                <div className="ask-chips">
                  {["Hi, I'm interested. When can we meet?", "What's your last price?", "Is it in good working condition?", "Can you deliver to me?", "Is this still available?"].map((q) => (
                    <button key={q} className={`bouncy ${ask === q ? "on" : ""}`} onClick={() => setAsk(q)}>{q}</button>
                  ))}
                </div>
                <div className="ask-input">
                  <input value={ask} onChange={(e) => setAsk(e.target.value.slice(0, 500))} aria-label="Message to seller" />
                  <button className="bouncy" disabled={!ask.trim()} onClick={() => {
                    const cid = R.openChat(l);
                    R.sendMessage(cid, ask);
                    nav.push({ name: "chat", id: cid });
                  }}>Send</button>
                </div>
              </div>
            </div>
          )}

          {!mine && (
            <div className="pad">
              <div className="trust">
                <span style={{ fontSize: 26 }}>✅</span>
                <span className="small"><b>Pay only after you see it.</b> Meet, check the item, then pay. Never send money or MoMo first.</span>
              </div>
            </div>
          )}

          <div className="pad"><div className="glass"><div className="t-md">Description</div><p className="mid" style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{l.description}</p></div></div>

          {seller && (
            <div className="pad">
              <button className="glass bouncy" style={{ width: "100%", textAlign: "left" }} onClick={() => nav.push({ name: "seller", id: seller.id })}>
                <div className="tiny lo" style={{ fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>ABOUT THE SELLER</div>
                <div className="row" style={{ gap: 12 }}>
                  <Avatar name={seller.name} size={54} photo={seller.photo} ring />
                  <span className="grow">
                    <span className="row" style={{ gap: 6 }}><span className="t-md">{mine ? "You" : seller.name}</span>{seller.verified && <span className="label sky">✔ Verified</span>}</span>
                    {count > 0 ? <RatingStars rating={rating} count={count} /> : <div className="tiny lo">No reviews yet</div>}
                    <div className="tiny lo">📍 {seller.area}, {seller.county}</div>
                  </span>
                  <span className="mid" style={{ fontSize: 24 }}>›</span>
                </div>
                <div className="seller-stats">
                  <div><div className="v">{R.bySeller(seller.id).filter((x) => x.status === "Active").length}</div><div className="k">For sale</div></div>
                  <div><div className="v">{count > 0 ? rating.toFixed(1) : "–"}</div><div className="k">Rating</div></div>
                  <div><div className="v">{seller.memberSince}</div><div className="k">On RackIt since</div></div>
                </div>
              </button>
            </div>
          )}

          {!mine ? (
            <div className="pad">
              <button className="glass bouncy row" style={{ width: "100%", textAlign: "left", gap: 12 }} onClick={() => nav.push({ name: "safety" })}>
                <span style={{ fontSize: 26 }}>🛡️</span>
                <span className="grow"><div className="t-md">Safety tips</div><div className="small mid">Meet in a busy public place in daytime.</div></span>
                <span className="mid" style={{ fontSize: 24 }}>›</span>
              </button>
            </div>
          ) : (
            <div className="pad">
              <div className="glass hl">
                <div className="t-md">📊 Your listing</div>
                <div className="row" style={{ marginTop: 10 }}>
                  {[[l.views, "Views"], [R.favoriteCount(l.id), "Saves"], [R.state.conversations.filter((c) => c.listingId === l.id).length, "Chats"]].map(([v, t]) => (
                    <div key={t as string} className="grow center"><div className="t-lg" style={{ fontSize: 22 }}>{v}</div><div className="tiny lo">{t}</div></div>
                  ))}
                </div>
                <button className="t-sm redl bouncy" style={{ marginTop: 10 }} onClick={() => setConfirmDelete(true)}>🗑 Delete listing</button>
              </div>
            </div>
          )}

          {R.similar(l).length > 0 && (<>
            <div className="pad"><SectionHeader title="Similar items" /></div>
            <ListingCarousel list={R.similar(l)} />
          </>)}
        </div>
      </div>

      <div className="bottombar solid">
        {mine ? (
          <div className="row" style={{ gap: 10 }}>
            <GhostButton size="lg" style={{ flex: 1 }} onClick={() => nav.push({ name: "sell", editId: l.id })}>✏️ Edit</GhostButton>
            {l.status === "Active"
              ? <GradButton style={{ flex: 1.3 }} onClick={() => R.markSold(l.id, true)}>Mark sold</GradButton>
              : <GradButton style={{ flex: 1.6 }} onClick={() => R.markSold(l.id, false)}>Relist item</GradButton>}
          </div>
        ) : l.status === "Sold" ? (
          <GhostButton style={{ width: "100%" }} color="var(--mid)">This item has been sold</GhostButton>
        ) : (
          <div className="row" style={{ gap: 10 }}>
            <GhostButton size="lg" style={{ flex: 1 }} onClick={() => setOfferOpen(true)}>💰 Offer</GhostButton>
            <GradButton style={{ flex: 1.2 }} onClick={() => nav.push({ name: "chat", id: R.openChat(l) })}>💬 Chat</GradButton>
          </div>
        )}
      </div>

      {full != null && (
        <div className="fullscreen" onClick={() => setFull(null)}><div style={{ width: "100%", aspectRatio: "0.8", borderRadius: 20, overflow: "hidden" }}><ListingImage l={l} index={full} /></div></div>
      )}
      {offerOpen && (
        <OfferDialog l={l} onDismiss={() => setOfferOpen(false)} onSend={(usd) => {
          setOfferOpen(false);
          const conv = R.openChat(l);
          R.sendMessage(conv, "", null, usd);
          nav.push({ name: "chat", id: conv });
        }} />
      )}
      {safety === "menu" && (
        <OptionsDialog title="Listing options" onDismiss={() => setSafety(null)}>
          <GhostButton onClick={() => setSafety("report")}>🚩 Report this listing</GhostButton>
          <GhostButton color="var(--red-light)" onClick={() => {
            R.block(l.sellerId); setSafety(null);
            toast(`${seller?.name || "Seller"} blocked. You won't see their items or chats.`); nav.pop();
          }}>🚫 Block this seller</GhostButton>
        </OptionsDialog>
      )}
      {safety === "report" && (
        <ReportDialog what="listing" onDismiss={() => setSafety(null)} onSend={async (reason) => {
          setSafety(null);
          if (await R.report({ listingId: l.id, userId: l.sellerId }, reason)) toast("Thanks. Our team will review this listing within 24 hours.");
        }} />
      )}
      {confirmDelete && (
        <Dialog title="Delete listing?" confirm="Delete" onDismiss={() => setConfirmDelete(false)} onConfirm={() => { setConfirmDelete(false); R.deleteListing(l.id); nav.pop(); }}>
          <div className="mid">"{l.title}" and its photos will be removed.</div>
        </Dialog>
      )}
    </>
  );
}

function TopBarSimple({ onBack }: { onBack: () => void }) {
  return <div className="topbar"><CircleBtn label="Back" onClick={onBack}><IconBack /></CircleBtn></div>;
}

export function OfferDialog({ l, onDismiss, onSend }: { l: Listing; onDismiss: () => void; onSend: (usd: number) => void }) {
  const [amount, setAmount] = useState(String(R.fromUsd(Math.max(1, Math.floor(l.price * 0.9)))));
  const v = parseInt(amount || "0", 10);
  return (
    <Dialog title="Make an offer" confirm="Send offer" confirmDisabled={!(v > 0)} onDismiss={onDismiss} onConfirm={() => onSend(R.toUsd(v))}>
      <div className="stack-sm">
        <div className="mid">Asking price: {R.money(l.price)}</div>
        <Field value={amount} onChange={(s) => setAmount(s.replace(/\D/g, "").slice(0, 8))} label="Your offer" inputMode="numeric" prefix={R.moneySymbol()} />
        <div className="row" style={{ gap: 8 }}>
          {[0.95, 0.9, 0.8].map((f) => <Chip key={f} label={`${Math.round(f * 100)}%`} on={false} onClick={() => setAmount(String(R.fromUsd(Math.max(1, Math.floor(l.price * f)))))} />)}
        </div>
      </div>
    </Dialog>
  );
}
