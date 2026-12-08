import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { R, useStore } from "../../lib/store";
import { pickImages, upload } from "../../lib/photos";
import { Avatar, Dialog, EmptyState, GhostButton, ListingImage, Photo, Row, Screen, T, TopBar, openDial, openWhatsApp, toast, tx } from "../../components/ui";
import { OfferDialog, ReportDialog } from "../../components/dialogs";

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|‍|️){1,8}$/u;
const GROUP_GAP = 3 * 60000;
const TIME_GAP = 15 * 60000;

function stampLabel(at: number) {
  const d = new Date(at), now = new Date();
  const t = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return t;
  if (now.getTime() - at < 6 * 86400000) return `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${t}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${t}`;
}

export default function Chat() {
  useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const c = R.conversation(id);
  const [draft, setDraft] = useState("");
  const [dialog, setDialog] = useState<null | "offer" | "menu" | "report">(null);
  const [sending, setSending] = useState(false);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const msgs = c ? R.messagesFor(id) : [];
  const typing = R.isTyping(id);

  useEffect(() => { if (c) R.markRead(id); }, [msgs.length, typing]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) return <Screen><TopBar title="" /><EmptyState emoji="💬" title="Chat not found" subtitle="This conversation is no longer available." /></Screen>;
  const name = R.otherName(c);
  const photo = R.otherPhoto(c);
  const otherId = R.otherId(c);
  const l = R.listing(c.listingId);
  const iAmSeller = l?.sellerId === R.myId;
  const quick = iAmSeller
    ? ["Yes, it's available 👍🏾", "Price is fixed, sorry.", "Where can we meet?", "I can deliver."]
    : ["Is this still available?", "What's your last price?", "Where can we meet?", "Can you deliver?"];
  const send = () => { if (draft.trim()) { R.sendMessage(id, draft); setDraft(""); } };
  const attach = async () => {
    const p = await pickImages();
    if (!p[0]) return;
    setSending(true);
    const url = await upload(p[0]);
    setSending(false);
    if (url) R.sendMessage(id, "", url);
  };
  const mine = msgs.filter((m) => m.fromId === R.myId);
  const lastSeenId = [...mine].reverse().find((m) => R.seenByOther(id, m.at))?.id;
  const lastMineId = mine[mine.length - 1]?.id;

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 8, paddingBottom: 8, flexDirection: "row", alignItems: "center", gap: 6, borderBottomWidth: 1, borderBottomColor: T.stroke }}>
        <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={{ padding: 8 }}><Text style={{ color: T.blueLight, fontSize: 30, lineHeight: 30 }}>‹</Text></Pressable>
        <Pressable style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10 }} onPress={() => router.push(`/seller/${otherId}`)}>
          <Avatar name={name} size={40} photo={photo} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={tx.md}>{name}</Text>
            <Text numberOfLines={1} style={{ color: typing ? T.mint : T.lo, fontSize: 12.5 }}>{typing ? "typing…" : c.title}</Text>
          </View>
        </Pressable>
        <Pressable accessibilityLabel="Call" onPress={() => openDial(R.otherPhone(c))} style={{ padding: 8 }}><Text style={{ fontSize: 20 }}>📞</Text></Pressable>
        <Pressable accessibilityLabel="WhatsApp" onPress={() => openWhatsApp(R.otherPhone(c))} style={{ padding: 8 }}><Text style={{ fontSize: 20 }}>🟢</Text></Pressable>
        <Pressable accessibilityLabel="More" onPress={() => setDialog("menu")} style={{ padding: 8 }}><Text style={{ color: T.hi, fontSize: 20, fontWeight: "900" }}>⋯</Text></Pressable>
      </View>

      {l && (
        <Pressable onPress={() => router.push(`/listing/${l.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, marginHorizontal: 10, marginTop: 8, borderRadius: 16, backgroundColor: T.glass }}>
          <View style={{ width: 44, height: 44, borderRadius: 10, overflow: "hidden" }}><ListingImage l={l} /></View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: T.hi, fontWeight: "600" }}>{l.title}</Text>
            <Text style={{ color: l.status === "Sold" ? T.redLight : T.mint, fontWeight: "700", fontSize: 13 }}>{R.money(l.price)}{l.status === "Sold" ? " · SOLD" : ""}</Text>
          </View>
          {!iAmSeller && l.status === "Active" && (
            <Pressable onPress={() => setDialog("offer")} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: "rgba(29,78,216,0.45)" }}>
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>Make offer</Text>
            </Pressable>
          )}
        </Pressable>
      )}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 16 }} keyboardDismissMode="interactive"
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}>
          <View style={{ alignItems: "center", paddingVertical: 20, gap: 4 }}>
            <Avatar name={name} size={84} photo={photo} />
            <Text style={tx.lg}>{name}</Text>
            <Text style={tx.small}>RackIt · {c.title}</Text>
            <Text style={[tx.tiny, { textAlign: "center", maxWidth: 260, marginTop: 8 }]}>🔒 Meet in a public place and pay only after you see the item.</Text>
          </View>
          {msgs.map((m, i) => {
            const prev = msgs[i - 1], next = msgs[i + 1];
            const me = m.fromId === R.myId;
            const showStamp = !prev || m.at - prev.at > TIME_GAP;
            const joinPrev = !showStamp && !!prev && prev.fromId === m.fromId && m.at - prev.at < GROUP_GAP;
            const joinNext = !!next && next.fromId === m.fromId && next.at - m.at < GROUP_GAP && next.at - m.at <= TIME_GAP;
            const big = !m.photo && m.offer == null && EMOJI_ONLY.test(m.text.trim());
            const r = 20, s = 6;
            const radius = me
              ? { borderTopLeftRadius: r, borderBottomLeftRadius: r, borderTopRightRadius: joinPrev ? s : r, borderBottomRightRadius: joinNext ? s : r }
              : { borderTopRightRadius: r, borderBottomRightRadius: r, borderTopLeftRadius: joinPrev ? s : r, borderBottomLeftRadius: joinNext ? s : r };
            return (
              <View key={m.id}>
                {showStamp && <Text style={[tx.tiny, { textAlign: "center", marginVertical: 10 }]}>{stampLabel(m.at)}</Text>}
                <View style={{ flexDirection: "row", justifyContent: me ? "flex-end" : "flex-start", alignItems: "flex-end", gap: 6, marginTop: joinPrev ? 2 : 8 }}>
                  {!me && <View style={{ width: 28 }}>{!joinNext && <Avatar name={name} size={28} photo={photo} />}</View>}
                  {big ? <Text style={{ fontSize: 40 }}>{m.text}</Text>
                    : m.offer != null ? (
                      <LinearGradient colors={[T.blue, T.red]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ paddingHorizontal: 16, paddingVertical: 10, maxWidth: "75%" }, radius]}>
                        <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 12 }}>{me ? "💰 You offered" : "💰 Offer"}</Text>
                        <Text style={{ color: "#fff", fontSize: 26, fontWeight: "800" }}>{R.money(m.offer)}</Text>
                      </LinearGradient>
                    ) : m.photo ? (
                      <View style={[{ width: 220, height: 260, overflow: "hidden" }, radius]}><Photo src={m.photo} /></View>
                    ) : (
                      <View style={[{ paddingHorizontal: 14, paddingVertical: 9, maxWidth: "75%", backgroundColor: me ? T.blue : "rgba(255,255,255,0.12)" }, radius]}>
                        <Text style={{ color: "#fff", fontSize: 16, lineHeight: 21 }}>{m.text}</Text>
                      </View>
                    )}
                </View>
                {me && m.id === lastSeenId && <View style={{ alignSelf: "flex-end", marginTop: 3 }}><Avatar name={name} size={15} photo={photo} /></View>}
                {me && m.id === lastMineId && m.id !== lastSeenId && <Text style={[tx.tiny, { alignSelf: "flex-end", marginTop: 3 }]}>Sent</Text>}
              </View>
            );
          })}
          {typing && (
            <Row gap={6} style={{ marginTop: 8 }}>
              <Avatar name={name} size={28} photo={photo} />
              <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.12)" }}><Text style={{ color: T.hi, letterSpacing: 2 }}>•••</Text></View>
            </Row>
          )}
        </ScrollView>

        {msgs.length < 4 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 10, gap: 8, paddingBottom: 8 }}>
            {quick.map((q) => (
              <Pressable key={q} onPress={() => R.sendMessage(id, q)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: T.blueLight }}>
                <Text style={{ color: T.blueLight, fontWeight: "600" }}>{q}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, paddingHorizontal: 8, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8), borderTopWidth: 1, borderTopColor: T.stroke }}>
          <Pressable accessibilityLabel="Send photo" onPress={attach} disabled={sending} style={{ padding: 9 }}>
            {sending ? <ActivityIndicator color={T.blueLight} /> : <Text style={{ fontSize: 22 }}>🖼️</Text>}
          </Pressable>
          {!iAmSeller && l?.status === "Active" && (
            <Pressable accessibilityLabel="Make an offer" onPress={() => setDialog("offer")} style={{ padding: 9 }}><Text style={{ fontSize: 22 }}>💰</Text></Pressable>
          )}
          <TextInput value={draft} placeholder="Aa" placeholderTextColor="rgba(255,255,255,0.45)" multiline keyboardAppearance="dark"
            onChangeText={(v) => { setDraft(v.slice(0, 1000)); R.typingIn(id); }}
            style={{ flex: 1, maxHeight: 120, minHeight: 40, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, color: T.hi, fontSize: 16, backgroundColor: "rgba(255,255,255,0.1)" }} />
          {draft.trim()
            ? <Pressable accessibilityLabel="Send" onPress={send} style={{ padding: 9 }}><Text style={{ color: T.blueLight, fontSize: 24, fontWeight: "800" }}>➤</Text></Pressable>
            : <Pressable accessibilityLabel="Send a thumbs up" onPress={() => R.sendMessage(id, "👍🏾")} style={{ padding: 7 }}><Text style={{ fontSize: 26 }}>👍🏾</Text></Pressable>}
        </View>
      </KeyboardAvoidingView>

      {l && <OfferDialog visible={dialog === "offer"} l={l} onDismiss={() => setDialog(null)} onSend={(usd) => { setDialog(null); R.sendMessage(id, "", null, usd); }} />}
      <Dialog visible={dialog === "menu"} title={name} confirm="Close" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
        <GhostButton onPress={() => setDialog("report")}>🚩 Report {name.split(" ")[0]}</GhostButton>
        <GhostButton color={T.redLight} onPress={() => { R.block(otherId); setDialog(null); toast(`${name} blocked. You won't see their items or chats.`); router.back(); }}>🚫 Block {name.split(" ")[0]}</GhostButton>
      </Dialog>
      <ReportDialog visible={dialog === "report"} what="user" onDismiss={() => setDialog(null)} onSend={async (reason) => {
        setDialog(null);
        if (await R.report({ userId: otherId }, `[chat ${id}] ${reason}`)) toast("Thanks. Our team will review this within 24 hours.");
      }} />
    </Screen>
  );
}
