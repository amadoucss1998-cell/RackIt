import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { R, useStore } from "../../lib/store";
import { Conversation } from "../../lib/seed";
import { chatTime, Avatar, EmptyState, Flag, GradButton, ListingImage, PAD, Row, Screen, T, tx } from "../../components/ui";

export default function Chats() {
  useStore();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  if (!R.currentUser) return (
    <Screen style={{ justifyContent: "center", padding: PAD, paddingBottom: insets.bottom + 110 }}>
      <EmptyState emoji="💬" title="Log in to chat" subtitle="Message sellers, make offers and get replies in one place." />
      <GradButton onPress={() => router.push({ pathname: "/welcome", params: { why: "to chat with buyers and sellers" } })}>Log in or sign up</GradButton>
    </Screen>
  );
  const convs = R.myConversations().filter((c) => !q.trim() || `${R.otherName(c)} ${c.title}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110 }}>
        <View style={{ paddingHorizontal: PAD, gap: 12, marginBottom: 8 }}>
          <Row><Text style={[tx.h2, { flex: 1 }]}>Chats</Text><Flag w={30} h={17} /></Row>
          <View style={{ height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.08)", paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text>🔍</Text>
            <TextInput value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor="rgba(255,255,255,0.45)" keyboardAppearance="dark" style={{ flex: 1, color: T.hi, fontSize: 16 }} />
          </View>
        </View>
        {convs.length === 0 && <EmptyState emoji="💬" title={q ? "No matching chats" : "No chats yet"} subtitle={q ? "Try another name or item." : 'Open any item and tap "Chat" to talk to the seller.'} />}
        {convs.map((c) => <ConversationRow key={c.id} c={c} />)}
      </ScrollView>
    </Screen>
  );
}

function ConversationRow({ c }: { c: Conversation }) {
  const last = R.lastMessage(c.id);
  const unread = R.unread(c.id) > 0;
  const name = R.otherName(c);
  const typing = R.isTyping(c.id);
  const l = R.listing(c.listingId);
  const preview = typing ? "typing…" : !last ? `About: ${c.title}`
    : last.offer != null ? (last.fromId === R.myId ? "You offered " : "Offered ") + R.money(last.offer)
      : last.photo && !last.text ? (last.fromId === R.myId ? "You sent a photo" : "Sent a photo") : (last.fromId === R.myId ? "You: " : "") + last.text;
  return (
    <Pressable onPress={() => router.push(`/chat/${c.id}`)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: PAD, paddingVertical: 10, backgroundColor: pressed ? "rgba(255,255,255,0.05)" : "transparent" })}>
      <View>
        <Avatar name={name} size={58} photo={R.otherPhoto(c)} />
        {l && <View style={{ position: "absolute", right: -4, bottom: -4, width: 26, height: 26, borderRadius: 8, overflow: "hidden", borderWidth: 2, borderColor: T.ink }}><ListingImage l={l} /></View>}
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: T.hi, fontSize: 17, fontWeight: unread ? "800" : "600" }}>{name}</Text>
        <Row gap={4}>
          <Text numberOfLines={1} style={{ flexShrink: 1, color: unread || typing ? T.hi : T.lo, fontWeight: unread ? "700" : "400", fontSize: 15 }}>{preview}</Text>
          {last && <Text numberOfLines={1} style={{ color: T.lo, fontSize: 15, flexShrink: 0 }}>· {chatTime(last.at)}</Text>}
        </Row>
      </View>
      {unread && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: T.blueLight }} />}
    </Pressable>
  );
}
