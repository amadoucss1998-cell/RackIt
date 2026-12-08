import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { R, useStore } from "../../lib/store";
import { GhostButton, GradButton, ListingImage, Screen, tx } from "../../components/ui";

export default function Posted() {
  useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const l = R.listing(id);
  useEffect(() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); }, []);
  return (
    <Screen style={{ alignItems: "center", justifyContent: "center", padding: 28, gap: 12 }}>
      <Text style={{ fontSize: 40 }}>🎉</Text>
      {l && <View style={{ width: 170, height: 170, borderRadius: 28, overflow: "hidden" }}><ListingImage l={l} /></View>}
      <Text style={[tx.h1, { textAlign: "center" }]}>Your item is live!</Text>
      <Text style={[tx.body, { textAlign: "center" }]}>Buyers can now find it and chat with you. Reply fast to sell faster.</Text>
      <View style={{ alignSelf: "stretch", gap: 10, marginTop: 8 }}>
        <GradButton onPress={() => router.replace(`/listing/${id}`)}>View listing</GradButton>
        <GhostButton onPress={() => router.replace("/sell")}>Sell another item</GhostButton>
      </View>
      <Pressable onPress={() => router.dismissTo("/")} style={{ padding: 8 }}><Text style={tx.body}>Back to home</Text></Pressable>
    </Screen>
  );
}
