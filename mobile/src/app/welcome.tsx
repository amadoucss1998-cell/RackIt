import { ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Flag, GhostButton, GradButton, Row, Screen, TagLogo, TopBar, Wordmark, tx } from "../components/ui";

export default function Welcome() {
  const { why } = useLocalSearchParams<{ why?: string }>();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <TopBar title="" />
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 0, paddingBottom: insets.bottom + 24, flexGrow: 1, justifyContent: "center" }}>
        <View style={{ alignItems: "center", marginBottom: 20 }}><TagLogo size={220} /></View>
        <Row gap={12}><Wordmark size={44} /><Flag w={54} h={30} /></Row>
        <Text style={[tx.body, { fontSize: 16.5, marginTop: 6 }]}>
          {why ? `Log in or create a free account ${why}.` : "Liberia's marketplace for second-hand stuff. Sell fast, buy smart."}
        </Text>
        <Row style={{ marginTop: 20 }}>
          {[["🆓", "Free to post"], ["💬", "In-app chat"], ["🛡️", "Safety first"]].map(([e, t]) => (
            <View key={t} style={{ flex: 1, alignItems: "center", borderRadius: 18, backgroundColor: "rgba(255,255,255,0.08)", paddingVertical: 12 }}>
              <Text style={{ fontSize: 22 }}>{e}</Text><Text style={tx.label}>{t}</Text>
            </View>
          ))}
        </Row>
        <View style={{ height: 24 }} />
        <GradButton onPress={() => router.push("/signup")}>Create free account</GradButton>
        <View style={{ height: 12 }} />
        <GhostButton onPress={() => router.push("/login")}>I already have an account</GhostButton>
      </ScrollView>
    </Screen>
  );
}
