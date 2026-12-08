import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { R, useStore } from "../../lib/store";
import {
  Avatar, CircleBtn, Dialog, EmptyState, Field, Glass, GhostButton, ListingGrid, PAD, RatingStars, Row, Screen, SectionHeader, T, TopBar,
  openDial, openWhatsApp, toast, tx,
} from "../../components/ui";
import { ReportDialog } from "../../components/dialogs";

export default function SellerProfile() {
  useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = R.seller(id);
  const [dialog, setDialog] = useState<null | "review" | "menu" | "report">(null);
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  if (!s) return <Screen><TopBar title="Not found" /><EmptyState emoji="🔎" title="Not available" subtitle="This seller's account no longer exists." /></Screen>;
  const isMe = s.id === R.myId;
  const all = R.bySeller(s.id);
  const active = all.filter((l) => l.status === "Active");
  const sold = all.filter((l) => l.status === "Sold").length;
  const [rating, count] = R.sellerRating(s.id);
  const reviews = R.reviewsFor(s.id);
  return (
    <Screen>
      <TopBar title={isMe ? "Your shop" : s.name}
        right={!isMe ? <CircleBtn label="More" onPress={() => setDialog("menu")}><Text style={{ color: "#fff", fontSize: 18, fontWeight: "900" }}>⋯</Text></CircleBtn> : undefined} />
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 40 }}>
        <View style={{ alignItems: "center", paddingHorizontal: PAD }}>
          <Avatar name={s.name} size={104} photo={s.photo} ring />
          <Text style={[tx.h3, { marginTop: 10 }]}>{s.name}</Text>
          <Text style={tx.body}>📍 {s.area}, {s.county} · since {s.memberSince}</Text>
          <View style={{ marginTop: 6 }}><RatingStars rating={rating} count={count} /></View>
        </View>
        <Row style={{ paddingHorizontal: PAD }}>
          {([[active.length, "For sale"], [sold, "Sold"], [count ? rating.toFixed(1) : "–", "Rating"]] as const).map(([v, t]) => (
            <Glass key={t} style={{ flex: 1, alignItems: "center", padding: 12 }}><Text style={[tx.h3, { fontSize: 22 }]}>{v}</Text><Text style={tx.tiny}>{t}</Text></Glass>
          ))}
        </Row>
        {!isMe && (
          <Row style={{ paddingHorizontal: PAD }}>
            <GhostButton style={{ flex: 1 }} onPress={() => openDial(s.phone)}>📞 Call</GhostButton>
            <GhostButton style={{ flex: 1 }} onPress={() => openWhatsApp(s.phone)}>🟢 WhatsApp</GhostButton>
          </Row>
        )}
        <SectionHeader title={`For sale (${active.length})`} />
        {active.length === 0 && <Text style={[tx.body, { paddingHorizontal: PAD }]}>No items for sale right now.</Text>}
        <ListingGrid list={active} />
        <SectionHeader title={`Reviews (${count})`} action={!isMe && !R.hasReviewed(s.id) ? "Write a review" : null} onAction={() => { setStars(5); setText(""); setDialog("review"); }} />
        {reviews.length === 0 && <Text style={[tx.body, { paddingHorizontal: PAD }]}>No reviews yet.</Text>}
        {reviews.map((r) => (
          <View key={r.id} style={{ paddingHorizontal: PAD }}>
            <Glass style={{ padding: 14 }}>
              <Row><Avatar name={r.author} size={34} /><Text style={[tx.md, { flex: 1, fontSize: 15 }]}>{r.author}</Text><Text style={{ color: T.amber }}>{"★".repeat(r.rating)}</Text></Row>
              <Text style={[tx.body, { marginTop: 6 }]}>{r.text}</Text>
            </Glass>
          </View>
        ))}
      </ScrollView>

      <Dialog visible={dialog === "review"} title={`Review ${s.name}`} confirm="Submit" onDismiss={() => setDialog(null)} onConfirm={() => { R.addReview(s.id, stars, text.trim()); setDialog(null); }}>
        <Row gap={6}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable key={i} accessibilityLabel={`${i} stars`} onPress={() => setStars(i)}><Text style={{ fontSize: 38, color: i <= stars ? T.amber : "rgba(255,255,255,0.2)" }}>★</Text></Pressable>
          ))}
        </Row>
        <Field value={text} onChange={(v) => setText(v.slice(0, 200))} label="How was the deal?" />
      </Dialog>
      <Dialog visible={dialog === "menu"} title={s.name} confirm="Close" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
        <GhostButton onPress={() => setDialog("report")}>🚩 Report this user</GhostButton>
        {R.isBlocked(s.id)
          ? <GhostButton onPress={() => { R.unblock(s.id); setDialog(null); toast(`${s.name} unblocked`); }}>✅ Unblock</GhostButton>
          : <GhostButton color={T.redLight} onPress={() => { R.block(s.id); setDialog(null); toast(`${s.name} blocked. You won't see their items or chats.`); router.back(); }}>🚫 Block this user</GhostButton>}
      </Dialog>
      <ReportDialog visible={dialog === "report"} what="user" onDismiss={() => setDialog(null)} onSend={async (reason) => {
        setDialog(null);
        if (await R.report({ userId: s.id }, reason)) toast("Thanks. Our team will review this within 24 hours.");
      }} />
    </Screen>
  );
}
