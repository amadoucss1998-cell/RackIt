import { useState } from "react";
import { R, useStore } from "../store";
import { categories, conditions, counties } from "../seed";
import { Backdrop, Chip, ChipRow, Confetti, Field, FieldLabel, GhostButton, GradButton, ListingImage, PhotoPickerRow, ToggleCard, TopBar, useNav } from "../ui";

export function SellScreen({ editId }: { editId?: string }) {
  useStore();
  const nav = useNav();
  const existing = editId ? R.listing(editId) : null;
  const user = R.currentUser;
  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [cat, setCat] = useState(existing?.categoryId ?? categories[0].id);
  const [cond, setCond] = useState(existing?.condition ?? "Good");
  const [price, setPrice] = useState(existing ? String(R.fromUsd(existing.price)) : "");
  const [negotiable, setNegotiable] = useState(existing?.negotiable ?? true);
  const [desc, setDesc] = useState(existing?.description ?? "");
  const [county, setCounty] = useState(existing?.county ?? user?.county ?? "Montserrado");
  const [area, setArea] = useState(existing?.area ?? user?.area ?? "");
  const [delivery, setDelivery] = useState(existing?.delivery ?? false);
  const amount = parseInt(price || "0", 10);
  const valid = !!title.trim() && amount > 0 && !!desc.trim();

  const submit = () => {
    const usd = R.toUsd(amount);
    const data = {
      title: title.trim(), categoryId: cat, condition: cond, price: usd, negotiable, description: desc.trim(),
      county, area: area.trim() || county, photos, delivery,
    };
    if (existing) {
      R.updateListing({ ...existing, ...data });
      nav.pop();
    } else {
      const l = R.postListing(data);
      nav.replace({ name: "posted", id: l.id });
    }
  };

  return (
    <>
      <Backdrop />
      <TopBar title={existing ? "Edit listing" : "Sell an item"} onBack={nav.pop} />
      <div className="scroll">
        <div className="pad stack-sm" style={{ paddingBottom: 24 }}>
          <div className={`glass ${photos.length === 0 ? "hl" : ""}`}>
            <div className="t-md">📸 Photos ({photos.length}/8)</div>
            <div className="small mid">Add clear photos from different angles. The first photo is the cover.</div>
            <div style={{ height: 10 }} />
            <PhotoPickerRow photos={photos} onChange={setPhotos} />
          </div>
          <Field value={title} onChange={(v) => setTitle(v.slice(0, 70))} label="Title" placeholder="e.g. Samsung Galaxy A54, 128GB" />
          <FieldLabel>Category</FieldLabel>
          <div className="chip-flow">{categories.map((c) => <Chip key={c.id} label={`${c.emoji} ${c.name}`} on={cat === c.id} onClick={() => setCat(c.id)} />)}</div>
          <FieldLabel>Condition</FieldLabel>
          <div className="chip-flow">{conditions.map((c) => <Chip key={c} label={c} on={cond === c} onClick={() => setCond(c)} />)}</div>
          <Field value={price} onChange={(v) => setPrice(v.replace(/\D/g, "").slice(0, 9))} label="Price" inputMode="numeric" prefix={R.moneySymbol()} />
          {R.state.currency === "LRD" && amount > 0 && <div className="small lo">≈ US${R.toUsd(amount)}</div>}
          <ToggleCard emoji="🤝🏾" title="Open to offers" subtitle="Buyers can send you price offers in chat." on={negotiable} onChange={setNegotiable} />
          <Field value={desc} onChange={(v) => setDesc(v.slice(0, 1000))} label="Description" placeholder="Brand, model, size, how long you used it, any faults…" multiline />
          <FieldLabel>Location</FieldLabel>
          <div style={{ margin: "0 -20px" }}><ChipRow options={counties} selected={county} onSelect={setCounty} /></div>
          <Field value={area} onChange={(v) => setArea(v.slice(0, 40))} label="Town / community" placeholder="e.g. Sinkor" />
          <ToggleCard emoji="🚚" title="I can deliver" subtitle="Show buyers that delivery is possible." on={delivery} onChange={setDelivery} />
        </div>
      </div>
      <div className="bottombar">
        <GradButton style={{ width: "100%" }} disabled={!valid} onClick={submit}>
          {!valid ? "Add title, price and description" : existing ? "Save changes" : `Post for ${R.money(R.toUsd(amount))}`}
        </GradButton>
      </div>
    </>
  );
}

export function PostedScreen({ id }: { id: string }) {
  useStore();
  const nav = useNav();
  const l = R.listing(id);
  return (
    <>
      <Backdrop />
      <div className="scroll" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 28, textAlign: "center" }}>
        {l && <div className="pop" style={{ width: 170, height: 170, borderRadius: 28, overflow: "hidden" }}><ListingImage l={l} /></div>}
        <h1 className="h1 grad-text" style={{ marginTop: 18 }}>Your item is live!</h1>
        <p className="mid">Buyers can now find it and chat with you. Reply fast to sell faster.</p>
        <div style={{ height: 16 }} />
        <GradButton style={{ width: "100%" }} onClick={() => nav.replace({ name: "listing", id })}>View listing</GradButton>
        <div style={{ height: 10 }} />
        <GhostButton style={{ width: "100%" }} onClick={() => nav.replace({ name: "sell" })}>Sell another item</GhostButton>
        <button className="mid bouncy" style={{ marginTop: 12, padding: 8 }} onClick={() => nav.goTab(0)}>Back to home</button>
      </div>
      <Confetti />
    </>
  );
}
