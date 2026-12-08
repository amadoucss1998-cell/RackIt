import { ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Glass, Row, Screen, T, TopBar, tx } from "../components/ui";

const tips: [string, string, string][] = [
  ["🏪", "Meet in public", "Choose a busy place in daytime: a supermarket, bank area, petrol station or a well-known junction. Bring a friend if you can."],
  ["🔍", "Inspect before you pay", "Test phones, laptops and generators. Check IMEI, battery, scratches and that everything works."],
  ["💵", "Pay on the spot", "Never send cash, Orange Money or MTN MoMo before you see the item. Count money in front of each other."],
  ["📄", "Ask for papers", "For cars and motorbikes, check the registration documents and that the seller's name matches."],
  ["💬", "Keep chats in RackIt", "Keep the conversation in the app so you have a record of what was agreed."],
  ["🚩", "Report and block", "Use ⋯ on any listing or profile to report scams or block someone. Our team reviews reports within 24 hours."],
];

export default function Safety() {
  return (
    <Screen>
      <TopBar title="Trade safely" />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
        <LinearGradient colors={[T.flagBlue, "#6a0a1f"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 20 }}>
          <Text style={{ fontSize: 40 }}>🛡️</Text>
          <Text style={tx.h3}>Buy and sell with confidence</Text>
          <Text style={{ color: "rgba(255,255,255,0.85)" }}>Most deals go smoothly. These simple habits keep it that way.</Text>
        </LinearGradient>
        {tips.map(([e, t, d]) => (
          <Glass key={t}><Row gap={14} style={{ alignItems: "flex-start" }}>
            <Text style={{ fontSize: 28 }}>{e}</Text>
            <View style={{ flex: 1 }}><Text style={tx.md}>{t}</Text><Text style={tx.body}>{d}</Text></View>
          </Row></Glass>
        ))}
      </ScrollView>
    </Screen>
  );
}
