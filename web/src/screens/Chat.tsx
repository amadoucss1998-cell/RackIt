import { useEffect, useRef, useState } from "react";
import { R, useStore } from "../store";
import { Conversation } from "../seed";
import {
  Avatar, Backdrop, Chip, CircleBtn, EmptyState, Flag, IconBack, IconPhone, IconSend, ListingImage, Photo, Stagger, Stripes,
  openDial, openWhatsApp, useNav, useSinglePhotoPicker,
} from "../ui";
import { OfferDialog } from "./Listing";

function chatTime(at: number) {
  const d = new Date(at), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function MessagesTab() {
  useStore();
  const nav = useNav();
  const convs = R.myConversations();
  return (
    <div className="scroll tabpad" style={{ paddingTop: 16 }}>
      <div className="pad stack-sm">
        <div className="row"><h1 className="h2 grow" style={{ fontSize: 28 }}>Messages</h1><Flag w={30} h={17} /></div>
        {convs.length === 0 && <EmptyState emoji="💬" title="No chats yet" subtitle={'Open any item and tap "Chat" to talk to the seller.'} />}
        {convs.map((c, i) => <Stagger key={c.id} i={i}><ConversationRow c={c} onClick={() => nav.push({ name: "chat", id: c.id })} /></Stagger>)}
      </div>
    </div>
  );
}

function ConversationRow({ c, onClick }: { c: Conversation; onClick: () => void }) {
  const last = R.lastMessage(c.id);
  const unread = R.unread(c.id);
  const name = R.otherName(c);
  const typing = R.isTyping(c.id);
  const l = R.listing(c.listingId);
  const preview = typing ? "typing…" : !last ? "Say hello 👋🏾"
    : last.offer != null ? (last.fromId === R.myId ? "You offered " : "Offer: ") + R.money(last.offer)
      : last.photo && !last.text ? "📷 Photo" : (last.fromId === R.myId ? "You: " : "") + last.text;
  return (
    <button className={`glass bouncy row ${unread ? "hl" : ""}`} style={{ width: "100%", textAlign: "left", gap: 12, padding: 14 }} onClick={onClick}>
      <span style={{ position: "relative", width: 58, height: 58, flex: "none" }}>
        <span style={{ display: "block", width: 54, height: 54, borderRadius: 16, overflow: "hidden" }}>{l ? <ListingImage l={l} /> : <Avatar name={name} size={54} />}</span>
        <span style={{ position: "absolute", right: 0, bottom: 0 }}><Avatar name={name} size={24} photo={R.otherPhoto(c)} /></span>
      </span>
      <span className="grow">
        <span className="row"><span className="t-md grow clamp1">{name}</span>{last && <span className="tiny lo">{chatTime(last.at)}</span>}</span>
        <span className="label redl clamp1" style={{ display: "block" }}>{c.title}</span>
        <span className="row" style={{ gap: 8 }}>
          <span className="grow clamp1" style={{ color: unread || typing ? "var(--hi)" : "var(--mid)" }}>{preview}</span>
          {unread > 0 && <span style={{ minWidth: 22, height: 22, borderRadius: 11, background: "var(--red)", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700 }}>{unread}</span>}
        </span>
      </span>
    </button>
  );
}

export function ChatScreen({ id }: { id: string }) {
  useStore();
  const nav = useNav();
  const c = R.conversation(id);
  const [draft, setDraft] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const [attach, pickerEl] = useSinglePhotoPicker((ref) => R.sendMessage(id, "", ref));
  const msgs = c ? R.messagesFor(id) : [];
  const typing = R.isTyping(id);

  useEffect(() => {
    if (!c) return;
    R.markRead(id);
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs.length, typing]);

  if (!c) return <div className="topbar"><CircleBtn label="Back" onClick={nav.pop}><IconBack /></CircleBtn></div>;
  const name = R.otherName(c);
  const l = R.listing(c.listingId);
  const iAmSeller = l?.sellerId === R.myId;
  const quick = iAmSeller
    ? ["Yes, it's available 👍🏾", "Price is fixed, sorry.", "Where can we meet?", "I can deliver."]
    : ["Is this still available?", "What's your last price?", "Where can we meet?", "Can you deliver?"];
  const send = () => { if (draft.trim()) { R.sendMessage(id, draft); setDraft(""); } };

  return (
    <>
      <Backdrop />
      <div className="row" style={{ gap: 10, padding: "10px 12px", background: "rgba(10,21,52,.9)", position: "relative", zIndex: 2 }}>
        <CircleBtn label="Back" onClick={nav.pop}><IconBack /></CircleBtn>
        <Avatar name={name} size={42} photo={R.otherPhoto(c)} />
        <span className="grow">
          <div className="t-md clamp1">{name}</div>
          <div className="tiny clamp1" style={{ color: typing ? "var(--mint)" : "var(--lo)" }}>{typing ? "typing…" : c.title}</div>
        </span>
        <CircleBtn label="Call" onClick={() => openDial(R.otherPhone(c))}><IconPhone size={20} /></CircleBtn>
        <CircleBtn label="WhatsApp" onClick={() => openWhatsApp(R.otherPhone(c))}><span style={{ fontSize: 16 }}>🟢</span></CircleBtn>
      </div>
      <Stripes h={3} style={{ position: "relative", zIndex: 2 }} />
      {l && (
        <div className="row bouncy" style={{ gap: 12, padding: "10px 14px", background: "rgba(10,21,52,.8)", position: "relative", zIndex: 2 }} onClick={() => nav.push({ name: "listing", id: l.id })}>
          <span style={{ width: 46, height: 46, borderRadius: 12, overflow: "hidden", flex: "none" }}><ListingImage l={l} /></span>
          <span className="grow">
            <div className="t-sm clamp1">{l.title}</div>
            <div className="t-sm" style={{ color: l.status === "Sold" ? "var(--red-light)" : "var(--mint)" }}>{R.money(l.price)}{l.status === "Sold" ? "  ·  SOLD" : ""}</div>
          </span>
          {!iAmSeller && l.status === "Active" && (
            <button className="bouncy t-sm" style={{ background: "var(--red)", borderRadius: 999, padding: "7px 12px" }} onClick={(e) => { e.stopPropagation(); setOfferOpen(true); }}>💰 Offer</button>
          )}
        </div>
      )}

      <div className="scroll" ref={list} style={{ padding: 14 }}>
        <div className="center" style={{ marginBottom: 10 }}>
          <span className="tiny lo" style={{ display: "inline-block", borderRadius: 12, background: "rgba(255,255,255,.08)", padding: "8px 12px" }}>
            🔒 Chat about "{c.title}". Meet in a public place and pay only after you see the item.
          </span>
        </div>
        {msgs.map((m, i) => {
          const mine = m.fromId === R.myId;
          const next = msgs[i + 1];
          const showTime = !next || next.fromId !== m.fromId || next.at - m.at > 5 * 60000 || (mine && !msgs.slice(i + 1).some((x) => x.fromId === R.myId));
          return (
            <div key={m.id} className={`bubble-row ${mine ? "me" : "them"}`} style={{ marginTop: 6 }}>
              <div className={`bubble ${m.offer != null ? "offer" : mine ? "me" : "them"}`} style={m.photo ? { padding: 6 } : undefined}>
                {m.offer != null && (
                  <div style={{ padding: "12px 16px" }}>
                    <div className="label" style={{ color: "rgba(255,255,255,.85)" }}>{mine ? "💰 You offered" : "💰 Offer received"}</div>
                    <div style={{ fontSize: 24, fontWeight: 700 }}>{R.money(m.offer)}</div>
                  </div>
                )}
                {m.photo && <div style={{ width: 220, height: 220, borderRadius: 16, overflow: "hidden" }}><Photo src={m.photo} /></div>}
                {m.text && <div className="txt">{m.text}</div>}
              </div>
              {showTime && <div className="tiny lo" style={{ margin: "3px 6px 4px" }}>{chatTime(m.at)}{mine ? (R.seenByOther(id, m.at) ? "  · Seen" : "  ✓") : ""}</div>}
            </div>
          );
        })}
        {typing && <div style={{ marginTop: 6 }}><span className="typing"><i /><i /><i /></span></div>}
      </div>

      {msgs.length < 4 && (
        <div className="chip-row" style={{ padding: "8px 12px", position: "relative", zIndex: 2 }}>
          {quick.map((q) => <Chip key={q} label={q} on={false} onClick={() => R.sendMessage(id, q)} />)}
        </div>
      )}
      <div className="composer">
        <button className="send bouncy" style={{ color: "var(--hi)" }} aria-label="Send photo" onClick={attach}>＋</button>
        {pickerEl}
        <textarea rows={1} value={draft} placeholder="Type a message…" aria-label="Message" onChange={(e) => { setDraft(e.target.value.slice(0, 1000)); R.typingIn(id); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button className={`send bouncy ${draft.trim() ? "on" : ""}`} aria-label="Send" onClick={send}><IconSend size={20} /></button>
      </div>
      {offerOpen && l && <OfferDialog l={l} onDismiss={() => setOfferOpen(false)} onSend={(usd) => { setOfferOpen(false); R.sendMessage(id, "", null, usd); }} />}
    </>
  );
}
