import { useState } from "react";
import { R, useStore } from "../store";
import { Avatar, Backdrop, CircleBtn, Dialog, Field, GhostButton, IconMore, ListingGrid, OptionsDialog, RatingStars, ReportDialog, SectionHeader, TopBar, toast, useNav } from "../ui";

export function SellerProfileScreen({ id }: { id: string }) {
  useStore();
  const nav = useNav();
  const s = R.seller(id);
  const [reviewing, setReviewing] = useState(false);
  const [safety, setSafety] = useState<null | "menu" | "report">(null);
  if (!s) return <><TopBar title="Not found" onBack={nav.pop} /><div className="empty"><span className="e">🔎</span><div className="t-lg">Not available</div></div></>;
  const isMe = s.id === R.myId;
  const all = R.bySeller(s.id);
  const active = all.filter((l) => l.status === "Active");
  const sold = all.filter((l) => l.status === "Sold").length;
  const [rating, count] = R.sellerRating(s.id);
  const reviews = R.reviewsFor(s.id);
  return (
    <>
      <Backdrop />
      <TopBar title={isMe ? "Your shop" : s.name} onBack={nav.pop}
        right={isMe ? undefined : <CircleBtn label="More options" onClick={() => setSafety("menu")}><IconMore /></CircleBtn>} />
      <div className="scroll" style={{ paddingBottom: 40 }}>
        <div className="stack">
          <div className="pad center" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span className="pop"><Avatar name={s.name} size={104} photo={s.photo} ring /></span>
            <div className="row" style={{ gap: 6, marginTop: 10 }}><span className="h3">{s.name}</span>{s.verified && <span className="sky" style={{ fontWeight: 700, fontSize: 20 }}>✔</span>}</div>
            <div className="mid">📍 {s.area}, {s.county} · since {s.memberSince}</div>
            <div style={{ marginTop: 6 }}><RatingStars rating={rating} count={count} /></div>
          </div>
          <div className="pad row" style={{ gap: 10 }}>
            {[[active.length, "For sale"], [sold, "Sold"], [count ? rating.toFixed(1) : "–", "Rating"]].map(([v, t]) => (
              <div key={t as string} className="glass grow center" style={{ padding: 12 }}><div className="t-lg" style={{ fontSize: 22 }}>{v}</div><div className="tiny lo">{t}</div></div>
            ))}
          </div>
          <div className="pad"><SectionHeader title={`For sale (${active.length})`} /></div>
          {active.length === 0 && <div className="pad mid">No items for sale right now.</div>}
          <ListingGrid list={active} />
          <div className="pad"><SectionHeader title={`Reviews (${count})`} action={!isMe && R.canReview(s.id) && !R.hasReviewed(s.id) ? "Write a review" : null} onAction={() => setReviewing(true)} /></div>
          {reviews.length === 0 && <div className="pad mid">No reviews yet.</div>}
          {reviews.map((r) => (
            <div key={r.id} className="pad">
              <div className="glass" style={{ padding: 14 }}>
                <div className="row" style={{ gap: 10 }}><Avatar name={r.author} size={34} /><span className="t-sm grow">{r.author}</span><span className="gold">{"★".repeat(r.rating)}</span></div>
                <div className="mid" style={{ marginTop: 6 }}>{r.text}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {reviewing && <ReviewDialog name={s.name} onDismiss={() => setReviewing(false)} onSubmit={(st, t) => { R.addReview(s.id, st, t); setReviewing(false); }} />}
      {safety === "menu" && (
        <OptionsDialog title={s.name} onDismiss={() => setSafety(null)}>
          <GhostButton onClick={() => setSafety("report")}>🚩 Report this user</GhostButton>
          {R.isBlocked(s.id)
            ? <GhostButton onClick={() => { R.unblock(s.id); setSafety(null); toast(`${s.name} unblocked`); }}>✅ Unblock</GhostButton>
            : <GhostButton color="var(--red-light)" onClick={() => {
                R.block(s.id); setSafety(null); toast(`${s.name} blocked. You won't see their items or chats.`); nav.pop();
              }}>🚫 Block this user</GhostButton>}
        </OptionsDialog>
      )}
      {safety === "report" && (
        <ReportDialog what="user" onDismiss={() => setSafety(null)} onSend={async (reason) => {
          setSafety(null);
          if (await R.report({ userId: s.id }, reason)) toast("Thanks. Our team will review this within 24 hours.");
        }} />
      )}
    </>
  );
}

function ReviewDialog({ name, onDismiss, onSubmit }: { name: string; onDismiss: () => void; onSubmit: (s: number, t: string) => void }) {
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  return (
    <Dialog title={`Review ${name}`} confirm="Submit" onDismiss={onDismiss} onConfirm={() => onSubmit(stars, text.trim())}>
      <div className="row" style={{ gap: 6 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} className="bouncy" aria-label={`${i} stars`} onClick={() => setStars(i)} style={{ fontSize: 38, color: i <= stars ? "var(--amber)" : "rgba(255,255,255,.2)" }}>★</button>
        ))}
      </div>
      <div style={{ height: 10 }} />
      <Field value={text} onChange={(v) => setText(v.slice(0, 200))} label="How was the deal?" multiline rows={2} />
    </Dialog>
  );
}
