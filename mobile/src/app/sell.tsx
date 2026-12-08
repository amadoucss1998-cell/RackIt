import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { R, useStore } from "../lib/store";
import { categories, conditions, counties } from "../lib/seed";
import { BottomBar, Chip, ChipFlow, ChipRow, Field, FieldLabel, Glass, GradButton, PhotoPickerRow, Screen, ToggleCard, TopBar, tx } from "../components/ui";

export default function Sell() {
  useStore();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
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
    const data = {
      title: title.trim(), categoryId: cat, condition: cond, price: R.toUsd(amount), negotiable, description: desc.trim(),
      county, area: area.trim() || county, photos, delivery,
    };
    if (existing) {
      R.updateListing({ ...existing, ...data });
      router.back();
    } else {
      const l = R.postListing(data);
      router.replace(`/posted/${l.id}`);
    }
  };

  return (
    <Screen>
      <TopBar title={existing ? "Edit listing" : "Sell an item"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 30 }}>
          <Glass hl={photos.length === 0}>
            <Text style={tx.md}>📸 Photos ({photos.length}/8)</Text>
            <Text style={[tx.small, { marginBottom: 10 }]}>Add clear photos from different angles. The first photo is the cover.</Text>
            <PhotoPickerRow photos={photos} onChange={setPhotos} />
          </Glass>
          <Field value={title} onChange={(v) => setTitle(v.slice(0, 70))} label="Title" placeholder="e.g. Samsung Galaxy A54, 128GB" />
          <FieldLabel>Category</FieldLabel>
          <ChipFlow>{categories.map((c) => <Chip key={c.id} label={`${c.emoji} ${c.name}`} on={cat === c.id} onPress={() => setCat(c.id)} />)}</ChipFlow>
          <FieldLabel>Condition</FieldLabel>
          <ChipFlow>{conditions.map((c) => <Chip key={c} label={c} on={cond === c} onPress={() => setCond(c)} />)}</ChipFlow>
          <Field value={price} onChange={(v) => setPrice(v.replace(/\D/g, "").slice(0, 9))} label="Price" keyboard="number-pad" prefix={R.moneySymbol()} />
          {R.state.currency === "LRD" && amount > 0 && <Text style={tx.label}>≈ US${R.toUsd(amount)}</Text>}
          <ToggleCard emoji="🤝🏾" title="Open to offers" subtitle="Buyers can send you price offers in chat." on={negotiable} onChange={setNegotiable} />
          <Field value={desc} onChange={(v) => setDesc(v.slice(0, 1000))} label="Description" placeholder="Brand, model, size, how long you used it, any faults…" multiline />
          <FieldLabel>Location</FieldLabel>
          <View style={{ marginHorizontal: -20 }}><ChipRow options={counties} selected={county} onSelect={setCounty} /></View>
          <Field value={area} onChange={(v) => setArea(v.slice(0, 40))} label="Town / community" placeholder="e.g. Sinkor" autoCapitalize="words" />
          <ToggleCard emoji="🚚" title="I can deliver" subtitle="Show buyers that delivery is possible." on={delivery} onChange={setDelivery} />
        </ScrollView>
        <BottomBar>
          <GradButton disabled={!valid} onPress={submit}>
            {!valid ? "Add title, price and description" : existing ? "Save changes" : `Post for ${R.money(R.toUsd(amount))}`}
          </GradButton>
        </BottomBar>
      </KeyboardAvoidingView>
    </Screen>
  );
}
