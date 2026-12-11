import { useEffect, useState } from "react";
import { enablePush, getPrefs, needsHomeScreen, pushSupported, setPrefs, PushPrefs } from "../push";
import { R, useStore } from "../store";
import { counties } from "../seed";
import { deletePhoto } from "../photos";
import {
  Avatar, Backdrop, Chip, CurrencyToggle, Dialog, EmptyState, Field, FieldLabel, GhostButton, GradButton, IconEdit, ListingGrid,
  RatingStars, SectionHeader, Segmented, Stagger, TopBar, ToggleCard, toast, useNav, useSinglePhotoPicker, SecurityQuestionPicker,
} from "../ui";

export function ProfileTab() {
  useStore();
  const nav = useNav();
  const user = R.currentUser;
  const [seg, setSeg] = useState(0);
  const [dialog, setDialog] = useState<string | null>(null);
  const [secQ, setSecQ] = useState("");
  const [secA, setSecA] = useState("");
  const [secErr, setSecErr] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState(String(R.state.lrdRate));
  const [prefs, setPrefsState] = useState<PushPrefs>({ on: false, messages: true, listings: true });
  const [pushBusy, setPushBusy] = useState(false);
  useEffect(() => { getPrefs().then(setPrefsState).catch(() => {}); }, [dialog]);
  const [pick, pickerEl] = useSinglePhotoPicker((ref) => { if (user?.photo) deletePhoto(user.photo); R.setProfilePhoto(ref); });
  if (!user) return null;
  const mine = R.myListings();
  const active = mine.filter((l) => l.status === "Active");
  const sold = mine.filter((l) => l.status === "Sold");
  const saved = R.myFavorites();
  const [rating, count] = R.sellerRating(user.id);
  const list = seg === 0 ? active : seg === 1 ? sold : saved;

  return (
    <div className="scroll tabpad" style={{ paddingTop: 16 }}>
      <div className="stack">
        <div className="pad row"><h1 className="h2 grow" style={{ fontSize: 28 }}>Profile</h1><CurrencyToggle /></div>
        <div className="pad">
          <div className="glass hl" style={{ padding: 20 }}>
            <div className="row" style={{ gap: 16 }}>
              <button className="bouncy" style={{ position: "relative" }} onClick={pick} aria-label="Change photo">
                <Avatar name={user.name} size={84} photo={user.photo} ring />
                <span style={{ position: "absolute", right: 0, bottom: 0, width: 28, height: 28, borderRadius: "50%", background: "var(--red)", display: "grid", placeItems: "center" }}><IconEdit size={15} /></span>
              </button>
              {pickerEl}
              <div className="grow">
                <div className="t-lg" style={{ fontSize: 22 }}>{user.name}</div>
                <div className="small mid">📍 {user.area}, {user.county}</div>
                <div style={{ marginTop: 4 }}><RatingStars rating={rating} count={count} /></div>
              </div>
            </div>
            <div className="row" style={{ gap: 10, marginTop: 14 }}>
              <GhostButton size="sm" style={{ flex: 1 }} onClick={() => nav.push({ name: "seller", id: user.id })}>👀 My shop</GhostButton>
              <GradButton sm style={{ flex: 1 }} onClick={() => nav.push({ name: "sell" })}>📸 Sell</GradButton>
            </div>
          </div>
        </div>
        <div className="pad row" style={{ gap: 10 }}>
          {[[active.length, "Selling"], [sold.length, "Sold"], [mine.reduce((a, l) => a + l.views, 0), "Views"]].map(([v, t]) => (
            <div key={t as string} className="glass grow center" style={{ padding: 12 }}><div className="t-lg" style={{ fontSize: 22 }}>{v}</div><div className="tiny lo">{t}</div></div>
          ))}
        </div>
        <div className="pad"><Segmented options={[`Selling ${active.length}`, `Sold ${sold.length}`, `Saved ${saved.length}`]} selected={seg} onSelect={setSeg} /></div>
        {list.length === 0 && (
          seg === 0 ? <EmptyState emoji="📦" title="Nothing for sale yet" subtitle="Tap the + button to sell your first item. It's free!" />
            : seg === 1 ? <EmptyState emoji="🏷️" title="No sold items" subtitle="Mark an item as sold when the deal is done." />
              : <EmptyState emoji="❤️" title="No saved items" subtitle="Tap the heart on any item to save it for later." />
        )}
        <ListingGrid key={seg} list={list} />
        <div className="pad"><SectionHeader title="Settings" /></div>
        <div className="pad">
          <div className="glass tight">
            <SettingRow emoji="✏️" title="Edit profile" subtitle="Name, county and town" onClick={() => nav.push({ name: "editProfile" })} />
            <SettingRow emoji="💱" title="Currency" subtitle={R.state.currency === "LRD" ? "Liberian dollar (L$)" : "US dollar ($)"} onClick={() => R.toggleCurrency()} />
            <SettingRow emoji="📈" title="Exchange rate" subtitle={`US$1 = L$${R.state.lrdRate}`} onClick={() => { setRateDraft(String(R.state.lrdRate)); setDialog("rate"); }} />
            <SettingRow emoji="🔔" title="Notifications" subtitle={prefs.on ? "On for new messages and listings" : "Get alerts for messages and new items"} onClick={() => setDialog("notif")} />
            <SettingRow emoji="🔑" title="Security question" subtitle="Used to reset a forgotten password" onClick={() => { setSecQ(""); setSecA(""); setSecErr(null); setDialog("security"); }} />
            <SettingRow emoji="🚫" title="Blocked users" subtitle={R.state.blocked.length ? `${R.state.blocked.length} blocked` : "People you've blocked"} onClick={() => nav.push({ name: "blocked" })} />
            <SettingRow emoji="🛡️" title="Safety tips" subtitle="How to buy and sell safely" onClick={() => nav.push({ name: "safety" })} />
          </div>
        </div>
        <div className="pad">
          <div className="glass tight">
            <SettingRow emoji="ℹ️" title="About RackIt" subtitle="Version 1.0 · Built by Freedom Studio" onClick={() => setDialog("about")} />
            <SettingRow emoji="🚪" title="Log out" subtitle="Log back in with your phone and password" danger onClick={() => setDialog("logout")} />
          </div>
        </div>
      </div>

      {dialog === "rate" && (
        <Dialog title="Exchange rate" confirm="Save" onDismiss={() => setDialog(null)} onConfirm={() => { const v = parseInt(rateDraft, 10); if (v) R.updateRate(v); setDialog(null); }}>
          <div className="small mid" style={{ marginBottom: 10 }}>How many Liberian dollars equal US$1? Prices are converted with this rate.</div>
          <Field value={rateDraft} onChange={(v) => setRateDraft(v.replace(/\D/g, "").slice(0, 4))} label="L$ per US$1" inputMode="numeric" />
        </Dialog>
      )}
      {dialog === "about" && (
        <Dialog title="About RackIt" confirm="Close" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
          <p className="mid" style={{ margin: 0 }}>RackIt is Liberia's marketplace for second-hand and used items. Sell what you don't need and buy for less from people near you.</p>
          <p className="mid">Listings, chats and accounts are shared live with everyone on RackIt.</p>
        </Dialog>
      )}
      {dialog === "security" && (
        <Dialog title="Security question" confirm="Save" onDismiss={() => setDialog(null)} onConfirm={async () => {
          const err = !secQ ? "Please choose a question" : secA.trim().length < 2 ? "Please type an answer" : await R.setRecovery(secQ, secA);
          if (err) return setSecErr(err);
          setDialog(null);
          toast("Security question saved");
        }}>
          <SecurityQuestionPicker question={secQ} answer={secA} onQuestion={(q) => { setSecQ(q); setSecErr(null); }} onAnswer={(a) => { setSecA(a); setSecErr(null); }} />
          {secErr && <div className="small" style={{ color: "var(--red-light)", marginTop: 8 }}>{secErr}</div>}
        </Dialog>
      )}
      {dialog === "notif" && (
        <Dialog title="Notifications" confirm="Done" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
          {!prefs.on ? (
            <div className="stack-sm">
              <div className="mid">Get an alert on this device when someone messages you or a new item is posted on RackIt.</div>
              {!pushSupported() && <div className="small lo">This browser doesn't support notifications. Try Chrome, Edge or Firefox, or the RackIt app.</div>}
              {pushSupported() && needsHomeScreen() && <div className="small lo">On iPhone: tap Share → Add to Home Screen, open RackIt from your Home Screen, then turn on notifications here.</div>}
              <GradButton style={{ width: "100%" }} disabled={pushBusy || !pushSupported()} onClick={async () => {
                setPushBusy(true);
                const err = await enablePush();
                setPushBusy(false);
                if (err) return toast(err);
                setPrefsState(await getPrefs());
                toast("Notifications are on 🔔");
              }}>{pushBusy ? "Turning on…" : "Turn on notifications"}</GradButton>
            </div>
          ) : (
            <div className="stack-sm">
              <ToggleCard emoji="💬" title="New messages" subtitle="When a buyer or seller writes to you" on={prefs.messages}
                onChange={(b) => { setPrefsState({ ...prefs, messages: b }); setPrefs({ messages: b }); }} />
              <ToggleCard emoji="🆕" title="New listings" subtitle="When someone posts a new item" on={prefs.listings}
                onChange={(b) => { setPrefsState({ ...prefs, listings: b }); setPrefs({ listings: b }); }} />
            </div>
          )}
        </Dialog>
      )}
      {dialog === "logout" && (
        <Dialog title="Log out?" confirm="Log out" onDismiss={() => setDialog(null)} onConfirm={() => { setDialog(null); R.logout(); }}>
          <div className="mid">You'll need your phone number and password to log back in.</div>
        </Dialog>
      )}
    </div>
  );
}

function SettingRow({ emoji, title, subtitle, danger, onClick }: { emoji: string; title: string; subtitle: string; danger?: boolean; onClick: () => void }) {
  return (
    <button className="row bouncy" style={{ width: "100%", textAlign: "left", gap: 12, padding: 12, borderRadius: 18 }} onClick={onClick}>
      <span style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,.08)", display: "grid", placeItems: "center", fontSize: 18, flex: "none" }}>{emoji}</span>
      <span className="grow"><div className="t-sm" style={{ color: danger ? "var(--red-light)" : "var(--hi)" }}>{title}</div><div className="small lo">{subtitle}</div></span>
      <span className="lo" style={{ fontSize: 22 }}>›</span>
    </button>
  );
}

export function EditProfileScreen() {
  useStore();
  const nav = useNav();
  const user = R.currentUser;
  const [name, setName] = useState(user?.name ?? "");
  const [county, setCounty] = useState(user?.county ?? "Montserrado");
  const [area, setArea] = useState(user?.area ?? "");
  return (
    <>
      <Backdrop />
      <TopBar title="Edit profile" onBack={nav.pop} />
      <div className="scroll">
        <div className="pad stack-sm" style={{ paddingBottom: 24 }}>
          <Field value={name} onChange={(v) => setName(v.slice(0, 40))} label="Full name" />
          <FieldLabel>County</FieldLabel>
          <div className="chip-flow">{counties.map((c) => <Chip key={c} label={c} on={county === c} onClick={() => setCounty(c)} />)}</div>
          <Field value={area} onChange={(v) => setArea(v.slice(0, 40))} label="Town / community" />
          <div className="small lo">Phone: {user?.phone}</div>
        </div>
      </div>
      <div className="bottombar">
        <GradButton style={{ width: "100%" }} disabled={!name.trim()} onClick={() => { R.updateProfile(name, county, area); nav.pop(); }}>Save</GradButton>
      </div>
    </>
  );
}

const tips: [string, string, string][] = [
  ["🏪", "Meet in public", "Choose a busy place in daytime: a supermarket, bank area, petrol station or a well-known junction. Bring a friend if you can."],
  ["🔍", "Inspect before you pay", "Test phones, laptops and generators. Check IMEI, battery, scratches and that everything works."],
  ["💵", "Pay on the spot", "Never send cash, Orange Money or MTN MoMo before you see the item. Count money in front of each other."],
  ["📄", "Ask for papers", "For cars and motorbikes, check the registration documents and that the seller's name matches."],
  ["💬", "Keep chats in RackIt", "Keep the conversation in the app so you have a record of what was agreed."],
  ["🚩", "Watch for red flags", "Prices that look too good, pressure to pay fast, or sellers who won't meet are warning signs."],
];

export function BlockedScreen() {
  useStore();
  const nav = useNav();
  const users = R.blockedUsers();
  return (
    <>
      <Backdrop />
      <TopBar title="Blocked users" onBack={nav.pop} />
      <div className="scroll">
        <div className="pad stack-sm" style={{ paddingBottom: 40 }}>
          {users.length === 0 ? (
            <div className="empty"><span className="e">🙌🏾</span><div className="t-lg">No one blocked</div><div className="mid">Block someone from the ⋯ menu on their listing, profile or chat.</div></div>
          ) : users.map((u) => (
            <div key={u.id} className="glass row" style={{ gap: 12, padding: 12 }}>
              <Avatar name={u.name} size={44} photo={u.photo} />
              <div className="grow t-sm">{u.name}</div>
              <GhostButton size="sm" onClick={() => { R.unblock(u.id); toast(`${u.name} unblocked`); }}>Unblock</GhostButton>
            </div>
          ))}
          <div className="small lo" style={{ marginTop: 8 }}>Blocked people's items and chats are hidden from you in this browser.</div>
        </div>
      </div>
    </>
  );
}

export function SafetyScreen() {
  const nav = useNav();
  return (
    <>
      <Backdrop />
      <TopBar title="Trade safely" onBack={nav.pop} />
      <div className="scroll">
        <div className="pad stack-sm" style={{ paddingBottom: 40 }}>
          <div style={{ borderRadius: 26, padding: 20, background: "linear-gradient(120deg, var(--flag-blue), #6a0a1f)" }}>
            <div style={{ fontSize: 40 }}>🛡️</div>
            <div className="t-lg" style={{ fontSize: 22 }}>Buy and sell with confidence</div>
            <div style={{ color: "rgba(255,255,255,.85)" }}>Most deals go smoothly. These simple habits keep it that way.</div>
          </div>
          {tips.map(([e, t, d], i) => (
            <Stagger key={t} i={i}>
              <div className="glass row" style={{ alignItems: "flex-start", gap: 14 }}>
                <span style={{ fontSize: 28 }}>{e}</span>
                <span><div className="t-md" style={{ fontWeight: 700 }}>{t}</div><div className="mid">{d}</div></span>
              </div>
            </Stagger>
          ))}
        </div>
      </div>
    </>
  );
}
