import { useEffect, useState } from "react";
import { Dimensions, FlatList, Modal, Pressable, ScrollView, Share, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { R, useStore } from "../../lib/store";
import {
  Avatar, BottomBar, CircleBtn, Dialog, EmptyState, Glass, GhostButton, GradButton, HeartButton, ListingCarousel, ListingImage, PAD,
  RatingStars, Row, Screen, SectionHeader, StatusPill, T, TopBar, openDial, toast, tx,
} from "../../components/ui";
import { OfferDialog, ReportDialog } from "../../components/dialogs";

const W = Dimensions.get("window").width;
const ASKS = ["Hi, I'm interested. When can we meet?", "What's your last price?", "Is it in good working condition?", "Can you deliver to me?", "Is this still available?"];

export default function ListingDetail() {
  useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const l = R.listing(id);
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<null | "offer" | "delete" | "report" | "menu">(null);
  const [full, setFull] = useState<number | null>(null);
  const [ask, setAsk] = useState(ASKS[0]);

  useEffect(() => { R.addView(id); }, [id]);

  if (!l) return <Screen><TopBar title="" /><EmptyState emoji="🔎" title="Not available" subtitle="This item was removed." /></Screen>;
  const cat = R.category(l.categoryId);
  const mine = l.sellerId === R.myId;
  const seller = R.seller(l.sellerId);
  const [rating, count] = R.sellerRating(l.sellerId);
  const pages = Math.max(1, l.photos.length);

  const share = () => Share.share({ message: `Check out "${l.title}" for ${R.money(l.price)} on RackIt 🇱🇷 (${l.area}, ${l.county})` }).catch(() => {});
  const chat = () => router.push(`/chat/${R.openChat(l)}`);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ height: 390 }}>
          <FlatList
            data={Array.from({ length: pages }, (_, i) => i)} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(i) => String(i)}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / W))}
            renderItem={({ item }) => <Pressable onPress={() => l.photos.length && setFull(item)} style={{ width: W, height: 390 }}><ListingImage l={l} index={item} /></Pressable>}
          />
          <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.6)", "transparent"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 120 }} />
          <LinearGradient pointerEvents="none" colors={["transparent", T.ink]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 90 }} />
          <Row style={{ position: "absolute", left: 14, right: 14, top: insets.top + 8 }}>
            <CircleBtn label="Back" onPress={() => router.back()}><Text style={{ color: "#fff", fontSize: 22 }}>‹</Text></CircleBtn>
            <View style={{ flex: 1 }} />
            <CircleBtn label="Share" onPress={share}><Text style={{ color: "#fff", fontSize: 16 }}>⤴︎</Text></CircleBtn>
            {!mine && <HeartButton id={l.id} big />}
            {!mine && <CircleBtn label="More" onPress={() => setDialog("menu")}><Text style={{ color: "#fff", fontSize: 18, fontWeight: "900" }}>⋯</Text></CircleBtn>}
          </Row>
          {pages > 1 && (
            <Row gap={6} style={{ position: "absolute", left: 0, right: 0, bottom: 14, justifyContent: "center" }}>
              {Array.from({ length: pages }, (_, i) => <View key={i} style={{ width: i === page ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === page ? "#fff" : "rgba(255,255,255,0.45)" }} />)}
            </Row>
          )}
          {l.status === "Sold" && <View style={{ position: "absolute", left: 16, bottom: 16, backgroundColor: T.red, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 }}><Text style={{ color: "#fff", fontWeight: "900", fontSize: 18 }}>SOLD</Text></View>}
        </View>

        <View style={{ gap: 16 }}>
          <View style={{ paddingHorizontal: PAD }}>
            <Row>
              <Text style={{ color: T.mint, fontSize: 32, fontWeight: "800" }}>{R.money(l.price)}</Text>
              {l.negotiable && <StatusPill text="Negotiable" color={T.sky} />}
            </Row>
            {R.state.currency === "LRD" && <Text style={tx.label}>≈ US${l.price}</Text>}
            <Text style={[tx.h3, { marginTop: 6, fontSize: 24 }]}>{l.title}</Text>
            <Row style={{ marginTop: 12 }} gap={8}>
              {[["✨", l.condition, "Condition"], [cat.emoji, cat.name.split(" ")[0], "Category"], [l.delivery ? "🚚" : "🤝", l.delivery ? "Delivery" : "Pickup", "Handover"], [l.negotiable ? "💬" : "🔒", l.negotiable ? "Open" : "Fixed", "Price"]].map(([e, v, k]) => (
                <View key={k} style={{ flex: 1, alignItems: "center", padding: 10, borderRadius: 16, backgroundColor: T.glass, borderWidth: 1, borderColor: T.stroke }}>
                  <Text style={{ fontSize: 18 }}>{e}</Text>
                  <Text numberOfLines={1} style={{ color: T.hi, fontWeight: "700", fontSize: 13 }}>{v}</Text>
                  <Text style={tx.tiny}>{k}</Text>
                </View>
              ))}
            </Row>
            <Text style={[tx.label, { marginTop: 10 }]}>📍 {l.area}, {l.county} · 🕘 {R.timeAgo(l.createdAt)} · 👁 {l.views} · ❤️ {R.favoriteCount(l.id)}</Text>
          </View>

          {!mine && l.status === "Active" && (
            <View style={{ paddingHorizontal: PAD }}>
              <Glass style={{ gap: 10 }}>
                <Row><Avatar name={seller?.name ?? "?"} size={32} photo={seller?.photo} /><Text style={[tx.md, { flex: 1 }]}>Send {seller?.name.split(" ")[0] ?? "the seller"} a message</Text></Row>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {ASKS.map((q) => (
                    <Pressable key={q} onPress={() => setAsk(q)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: ask === q ? "rgba(29,78,216,0.5)" : "rgba(255,255,255,0.08)" }}>
                      <Text style={{ color: T.hi, fontSize: 13 }}>{q}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <Row>
                  <TextInput value={ask} onChangeText={(v) => setAsk(v.slice(0, 500))} keyboardAppearance="dark" style={{ flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 16, color: T.hi, backgroundColor: "rgba(255,255,255,0.08)" }} />
                  <GradButton sm disabled={!ask.trim()} onPress={() => { const cid = R.openChat(l); R.sendMessage(cid, ask); router.push(`/chat/${cid}`); }}>Send</GradButton>
                </Row>
              </Glass>
            </View>
          )}

          {!mine && (
            <View style={{ paddingHorizontal: PAD }}>
              <Row gap={12} style={{ padding: 14, borderRadius: 18, backgroundColor: "rgba(45,212,191,0.1)", borderWidth: 1, borderColor: "rgba(45,212,191,0.35)" }}>
                <Text style={{ fontSize: 26 }}>✅</Text>
                <Text style={[tx.small, { flex: 1 }]}><Text style={{ fontWeight: "800", color: T.hi }}>Pay only after you see it.</Text> Meet, check the item, then pay. Never send money or MoMo first.</Text>
              </Row>
            </View>
          )}

          <View style={{ paddingHorizontal: PAD }}><Glass><Text style={tx.md}>Description</Text><Text style={[tx.body, { marginTop: 6 }]}>{l.description}</Text></Glass></View>

          {seller && (
            <Pressable style={{ paddingHorizontal: PAD }} onPress={() => router.push(`/seller/${seller.id}`)}>
              <Glass>
                <Text style={[tx.tiny, { fontWeight: "800", letterSpacing: 1, marginBottom: 8 }]}>ABOUT THE SELLER</Text>
                <Row gap={12}>
                  <Avatar name={seller.name} size={54} photo={seller.photo} ring />
                  <View style={{ flex: 1 }}>
                    <Text style={tx.md}>{mine ? "You" : seller.name}</Text>
                    <RatingStars rating={rating} count={count} />
                    <Text style={tx.tiny}>📍 {seller.area}, {seller.county}</Text>
                  </View>
                  <Text style={{ color: T.mid, fontSize: 24 }}>›</Text>
                </Row>
                <Row style={{ marginTop: 12 }}>
                  {([[R.bySeller(seller.id).filter((x) => x.status === "Active").length, "For sale"], [count > 0 ? rating.toFixed(1) : "–", "Rating"], [seller.memberSince, "On RackIt since"]] as const).map(([v, k]) => (
                    <View key={k} style={{ flex: 1, alignItems: "center" }}><Text style={tx.lg}>{v}</Text><Text style={tx.tiny}>{k}</Text></View>
                  ))}
                </Row>
              </Glass>
            </Pressable>
          )}

          {mine ? (
            <View style={{ paddingHorizontal: PAD }}>
              <Glass hl>
                <Text style={tx.md}>📊 Your listing</Text>
                <Row style={{ marginTop: 10 }}>
                  {([[l.views, "Views"], [R.favoriteCount(l.id), "Saves"], [R.state.conversations.filter((c) => c.listingId === l.id).length, "Chats"]] as const).map(([v, t]) => (
                    <View key={t} style={{ flex: 1, alignItems: "center" }}><Text style={[tx.h3, { fontSize: 22 }]}>{v}</Text><Text style={tx.tiny}>{t}</Text></View>
                  ))}
                </Row>
                <Pressable onPress={() => setDialog("delete")} style={{ marginTop: 12 }}><Text style={{ color: T.redLight, fontWeight: "700" }}>🗑 Delete listing</Text></Pressable>
              </Glass>
            </View>
          ) : (
            <Pressable style={{ paddingHorizontal: PAD }} onPress={() => router.push("/safety")}>
              <Glass><Row gap={12}><Text style={{ fontSize: 26 }}>🛡️</Text><View style={{ flex: 1 }}><Text style={tx.md}>Safety tips</Text><Text style={tx.small}>Meet in a busy public place in daytime.</Text></View><Text style={{ color: T.mid, fontSize: 24 }}>›</Text></Row></Glass>
            </Pressable>
          )}

          {R.similar(l).length > 0 && (<>
            <SectionHeader title="Similar items" />
            <ListingCarousel list={R.similar(l)} />
          </>)}
        </View>
      </ScrollView>

      <BottomBar>
        {mine ? (
          <Row>
            <GhostButton style={{ flex: 1 }} onPress={() => router.push({ pathname: "/sell", params: { editId: l.id } })}>✏️ Edit</GhostButton>
            {l.status === "Active" ? (<>
              <GhostButton style={{ flex: 1 }} onPress={() => { R.boost(l.id); toast("Moved to the top of the feed!"); }}>🚀 Bump</GhostButton>
              <GradButton style={{ flex: 1.3 }} onPress={() => R.markSold(l.id, true)}>Mark sold</GradButton>
            </>) : <GradButton style={{ flex: 1.6 }} onPress={() => R.markSold(l.id, false)}>Relist item</GradButton>}
          </Row>
        ) : l.status === "Sold" ? (
          <GhostButton color={T.mid}>This item has been sold</GhostButton>
        ) : (
          <Row>
            <GhostButton style={{ width: 56 }} onPress={() => openDial(l.sellerPhone)}>📞</GhostButton>
            <GhostButton style={{ flex: 1 }} onPress={() => setDialog("offer")}>💰 Offer</GhostButton>
            <GradButton style={{ flex: 1.2 }} onPress={chat}>💬 Chat</GradButton>
          </Row>
        )}
      </BottomBar>

      <Modal visible={full != null} transparent animationType="fade" onRequestClose={() => setFull(null)}>
        <Pressable onPress={() => setFull(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.95)", justifyContent: "center", padding: 12 }}>
          <View style={{ width: "100%", aspectRatio: 0.8, borderRadius: 20, overflow: "hidden" }}>{full != null && <ListingImage l={l} index={full} />}</View>
        </Pressable>
      </Modal>
      <OfferDialog visible={dialog === "offer"} l={l} onDismiss={() => setDialog(null)} onSend={(usd) => {
        setDialog(null);
        const conv = R.openChat(l);
        R.sendMessage(conv, "", null, usd);
        router.push(`/chat/${conv}`);
      }} />
      <Dialog visible={dialog === "delete"} danger title="Delete listing?" confirm="Delete" onDismiss={() => setDialog(null)} onConfirm={() => { setDialog(null); R.deleteListing(l.id); router.back(); }}>
        <Text style={tx.body}>"{l.title}" and its photos will be removed.</Text>
      </Dialog>
      <Dialog visible={dialog === "menu"} title="Listing options" confirm="Close" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
        <GhostButton onPress={() => setDialog("report")}>🚩 Report this listing</GhostButton>
        <GhostButton color={T.redLight} onPress={() => { R.block(l.sellerId); setDialog(null); toast(`${l.sellerName || "Seller"} blocked. You won't see their items or chats.`); router.back(); }}>🚫 Block this seller</GhostButton>
      </Dialog>
      <ReportDialog visible={dialog === "report"} what="listing" onDismiss={() => setDialog(null)} onSend={async (reason) => {
        setDialog(null);
        if (await R.report({ listingId: l.id, userId: l.sellerId }, reason)) toast("Thanks. Our team will review this listing within 24 hours.");
      }} />
    </Screen>
  );
}
