import { useEffect, useRef, useState } from "react";
import { R, useStore } from "../store";
import { Conversation } from "../seed";
import {
  Avatar, CircleBtn, EmptyState, Flag, GhostButton, IconBack, IconMore, IconSearch, IconSend, ListingImage, OptionsDialog, Photo, ReportDialog, Stagger,
  toast, useNav, useSinglePhotoPicker,
} from "../ui";
import { OfferDialog } from "./Listing";
import { openChat } from "../push";

function chatTime(at: number) {
  const d = new Date(at), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function MessagesTab() {
  useStore();
  const nav = useNav();
  const [q, setQ] = useState("");
  const convs = R.myConversations().filter((c) => !q.trim() || `${R.otherName(c)} ${c.title}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="scroll tabpad" style={{ paddingTop: 16 }}>
      <div className="pad">
        <div className="row" style={{ gap: 10 }}><h1 className="h2 grow" style={{ fontSize: 28 }}>Chats</h1><Flag w={30} h={17} /></div>
        <div className="ms-search"><IconSearch /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search chats" /></div>
      </div>
      {convs.length === 0 && <div className="pad"><EmptyState emoji="💬" title={q ? "No matching chats" : "No chats yet"} subtitle={q ? "Try another name or item." : 'Open any item and tap "Chat" to talk to the seller.'} /></div>}
      <div>{convs.map((c, i) => <Stagger key={c.id} i={i}><ConversationRow c={c} onClick={() => nav.push({ name: "chat", id: c.id })} /></Stagger>)}</div>
    </div>
  );
}

function ConversationRow({ c, onClick }: { c: Conversation; onClick: () => void }) {
  const last = R.lastMessage(c.id);
  const unread = R.unread(c.id) > 0;
  const name = R.otherName(c);
  const typing = R.isTyping(c.id);
  const l = R.listing(c.listingId);
  const preview = typing ? "typing…" : !last ? `About: ${c.title}`
    : last.offer != null ? (last.fromId === R.myId ? "You offered " : "Offered ") + R.money(last.offer)
      : last.photo && !last.text ? (last.fromId === R.myId ? "You sent a photo" : "Sent a photo") : (last.fromId === R.myId ? "You: " : "") + last.text;
  return (
    <button className="ms-conv bouncy" onClick={onClick}>
      <span style={{ position: "relative", flex: "none" }}>
        <Avatar name={name} size={58} photo={R.otherPhoto(c)} />
        {l && <span className="ms-conv-thumb"><ListingImage l={l} /></span>}
      </span>
      <span className="grow" style={{ minWidth: 0 }}>
        <div className="clamp1" style={{ fontSize: 17, fontWeight: unread ? 800 : 600 }}>{name}</div>
        <div className="row" style={{ gap: 4, color: unread || typing ? "var(--hi)" : "var(--lo)", fontWeight: unread ? 700 : 400, fontSize: 15 }}>
          <span className="clamp1" style={{ minWidth: 0 }}>{preview}</span>
          {last && <span style={{ flex: "none" }}>· {chatTime(last.at)}</span>}
        </div>
      </span>
      {unread && <span className="ms-dot" />}
    </button>
  );
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|‍|️){1,8}$/u;
const GROUP_GAP = 3 * 60000;   // messages closer than this join into one group
const TIME_GAP = 15 * 60000;   // a time label appears after a pause this long

function stampLabel(at: number) {
  const d = new Date(at), now = new Date();
  const t = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return t;
  if (now.getTime() - at < 6 * 86400000) return `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${t}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${t}`;
}

function PhotoIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-1 16H6a.5.5 0 0 1-.4-.8l3-4a.5.5 0 0 1 .8 0l2.1 2.8 3.1-4.1a.5.5 0 0 1 .8 0l3 4a.5.5 0 0 1-.4.8zM8.5 10A1.5 1.5 0 1 1 8.5 7a1.5 1.5 0 0 1 0 3z" /></svg>;
}

export function ChatScreen({ id }: { id: string }) {
  useStore();
  const nav = useNav();
  const c = R.conversation(id);
  const [draft, setDraft] = useState("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [safety, setSafety] = useState<null | "menu" | "report">(null);
  const list = useRef<HTMLDivElement>(null);
  const [attach, pickerEl] = useSinglePhotoPicker((ref) => R.sendMessage(id, "", ref));
  const msgs = c ? R.messagesFor(id) : [];
  const typing = R.isTyping(id);

  useEffect(() => {
    openChat.id = id;
    return () => { if (openChat.id === id) openChat.id = null; };
  }, [id]);

  useEffect(() => {
    if (!c) return;
    R.markRead(id);
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs.length, typing]);

  if (!c) return <div className="topbar"><CircleBtn label="Back" onClick={nav.pop}><IconBack /></CircleBtn></div>;
  const name = R.otherName(c);
  const photo = R.otherPhoto(c);
  const l = R.listing(c.listingId);
  const iAmSeller = l?.sellerId === R.myId;
  const quick = iAmSeller
    ? ["Yes, it's available 👍🏾", "Price is fixed, sorry.", "Where can we meet?", "I can deliver."]
    : ["Is this still available?", "What's your last price?", "Where can we meet?", "Can you deliver?"];
  const send = () => { if (draft.trim()) { R.sendMessage(id, draft); setDraft(""); } };
  // my newest message the other person has seen (Messenger shows their little face under it)
  const mine = msgs.filter((m) => m.fromId === R.myId);
  const lastSeenId = [...mine].reverse().find((m) => R.seenByOther(id, m.at))?.id;
  const lastMineId = mine[mine.length - 1]?.id;

  return (
    <div className="ms">
      <header className="ms-head">
        <button className="ms-icon bouncy" aria-label="Back" onClick={nav.pop}><IconBack /></button>
        <button className="row grow" style={{ gap: 10, textAlign: "left", minWidth: 0 }} onClick={() => l && nav.push({ name: "seller", id: R.otherId(c) })}>
          <Avatar name={name} size={40} photo={photo} />
          <span style={{ minWidth: 0 }}>
            <div className="ms-name clamp1">{name}</div>
            <div className={`ms-sub clamp1 ${typing ? "on" : ""}`}>{typing ? "typing…" : c.title}</div>
          </span>
        </button>
        <button className="ms-icon bouncy" aria-label="More options" onClick={() => setSafety("menu")}><IconMore /></button>
      </header>

      {l && (
        <button className="ms-item bouncy" onClick={() => nav.push({ name: "listing", id: l.id })}>
          <span className="ms-item-img"><ListingImage l={l} /></span>
          <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
            <div className="clamp1" style={{ fontWeight: 600 }}>{l.title}</div>
            <div className="small" style={{ color: l.status === "Sold" ? "var(--red-light)" : "var(--mint)", fontWeight: 700 }}>{R.money(l.price)}{l.status === "Sold" ? " · SOLD" : ""}</div>
          </span>
          {!iAmSeller && l.status === "Active" && (
            <span className="ms-offer" onClick={(e) => { e.stopPropagation(); setOfferOpen(true); }}>Make offer</span>
          )}
        </button>
      )}

      <div className="ms-list" ref={list}>
        <div className="ms-intro">
          <Avatar name={name} size={84} photo={photo} />
          <div className="ms-intro-name">{name}</div>
          <div className="small lo">RackIt · {c.title}</div>
          <div className="tiny lo" style={{ marginTop: 10, maxWidth: 260 }}>🔒 Meet in a public place and pay only after you see the item.</div>
        </div>

        {msgs.map((m, i) => {
          const prev = msgs[i - 1], next = msgs[i + 1];
          const me = m.fromId === R.myId;
          const showStamp = !prev || m.at - prev.at > TIME_GAP;
          const joinPrev = !showStamp && !!prev && prev.fromId === m.fromId && m.at - prev.at < GROUP_GAP;
          const joinNext = !!next && next.fromId === m.fromId && next.at - m.at < GROUP_GAP && next.at - m.at <= TIME_GAP;
          const big = !m.photo && m.offer == null && EMOJI_ONLY.test(m.text.trim());
          const shape = `${me ? "me" : "them"}${joinPrev ? " jp" : ""}${joinNext ? " jn" : ""}`;
          return (
            <div key={m.id}>
              {showStamp && <div className="ms-stamp">{stampLabel(m.at)}</div>}
              <div className={`ms-row ${me ? "me" : "them"}`} style={{ marginTop: joinPrev ? 2 : 8 }}>
                {!me && <span className="ms-ava">{!joinNext && <Avatar name={name} size={28} photo={photo} />}</span>}
                {big ? <div className="ms-emoji">{m.text}</div>
                  : m.offer != null ? (
                    <div className={`ms-bubble offer ${shape}`}>
                      <div className="tiny" style={{ opacity: 0.85 }}>{me ? "💰 You offered" : "💰 Offer"}</div>
                      <div style={{ fontSize: 26, fontWeight: 800 }}>{R.money(m.offer)}</div>
                    </div>
                  ) : m.photo ? (
                    <div className={`ms-photo ${shape}`}><Photo src={m.photo} />{m.text && <div className="ms-cap">{m.text}</div>}</div>
                  ) : <div className={`ms-bubble ${shape}`}>{m.text}</div>}
              </div>
              {me && m.id === lastSeenId && <div className="ms-seen"><Avatar name={name} size={15} photo={photo} /></div>}
              {me && m.id === lastMineId && m.id !== lastSeenId && <div className="ms-sent">Sent</div>}
            </div>
          );
        })}

        {typing && (
          <div className="ms-row them" style={{ marginTop: 8 }}>
            <span className="ms-ava"><Avatar name={name} size={28} photo={photo} /></span>
            <span className="ms-typing"><i /><i /><i /></span>
          </div>
        )}
      </div>

      {msgs.length < 4 && (
        <div className="ms-quick">
          {quick.map((q) => <button key={q} className="bouncy" onClick={() => R.sendMessage(id, q)}>{q}</button>)}
        </div>
      )}

      <div className="ms-compose">
        <button className="ms-icon bouncy" aria-label="Send photo" onClick={attach}><PhotoIcon /></button>
        {!iAmSeller && l?.status === "Active" && (
          <button className="ms-icon bouncy" aria-label="Make an offer" style={{ fontSize: 20 }} onClick={() => setOfferOpen(true)}>💰</button>
        )}
        {pickerEl}
        <textarea rows={1} value={draft} placeholder="Aa" aria-label="Message"
          onChange={(e) => { setDraft(e.target.value.slice(0, 1000)); R.typingIn(id); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        {draft.trim()
          ? <button className="ms-icon bouncy" aria-label="Send" onClick={send}><IconSend size={24} /></button>
          : <button className="ms-icon bouncy" aria-label="Send a thumbs up" style={{ fontSize: 26 }} onClick={() => R.sendMessage(id, "👍🏾")}>👍🏾</button>}
      </div>
      {offerOpen && l && <OfferDialog l={l} onDismiss={() => setOfferOpen(false)} onSend={(usd) => { setOfferOpen(false); R.sendMessage(id, "", null, usd); }} />}
      {safety === "menu" && (
        <OptionsDialog title={name} onDismiss={() => setSafety(null)}>
          <GhostButton onClick={() => setSafety("report")}>🚩 Report {name.split(" ")[0]}</GhostButton>
          <GhostButton color="var(--red-light)" onClick={() => {
            R.block(R.otherId(c)); setSafety(null); toast(`${name} blocked. You won't see their items or chats.`); nav.pop();
          }}>🚫 Block {name.split(" ")[0]}</GhostButton>
        </OptionsDialog>
      )}
      {safety === "report" && (
        <ReportDialog what="user" onDismiss={() => setSafety(null)} onSend={async (reason) => {
          setSafety(null);
          if (await R.report({ userId: R.otherId(c) }, `[chat ${id}] ${reason}`)) toast("Thanks. Our team will review this within 24 hours.");
        }} />
      )}
    </div>
  );
}
