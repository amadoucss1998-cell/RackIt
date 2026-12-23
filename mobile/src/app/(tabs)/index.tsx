import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { R, useStore } from "../../lib/store";
import { categories } from "../../lib/seed";
import {
  Avatar, CurrencyToggle, Flag, Glass, GradButton, ListingCarousel, ListingGrid, PAD, Row, Screen, SectionHeader, T, TagLogo, goSell, greeting, tx,
} from "../../components/ui";

export default function Home() {
  useStore();
  const insets = useSafeAreaInsets();
  const user = R.currentUser;
  const fresh = R.freshToday();
  const near = R.nearMe();
  const deals = R.deals();
  const all = R.others();
  const rich = all.length >= 6;
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 110, gap: 18 }}>
        <Row style={{ paddingHorizontal: PAD }}>
          <View style={{ flex: 1 }}>
            <Row gap={8}><Flag /><Text style={tx.body}>{greeting()},</Text></Row>
            <Text style={tx.h2}>{user ? user.name.split(" ")[0] : "Welcome"} 👋🏾</Text>
            <Text style={tx.label}>{user ? `📍 ${user.area}, ${user.county}` : "Buy & sell anything in Liberia"}</Text>
          </View>
          <CurrencyToggle />
          {user ? <Pressable onPress={() => router.navigate("/profile")}><Avatar name={user.name} size={46} photo={user.photo} /></Pressable>
            : <GradButton sm onPress={() => router.push("/welcome")}>Log in</GradButton>}
        </Row>

        <View style={{ paddingHorizontal: PAD }}>
          <LinearGradient colors={[T.flagBlue, "#5b0a22"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 20, minHeight: 170, overflow: "hidden" }}>
            <View style={{ position: "absolute", right: -10, top: 6 }}><TagLogo size={150} /></View>
            <Text style={{ color: "#fff", fontSize: 25, lineHeight: 30, fontWeight: "800", maxWidth: 210 }}>Got stuff you{"\n"}no longer use?</Text>
            <Text style={{ color: "rgba(255,255,255,0.9)", marginTop: 6 }}>Turn it into cash today.</Text>
            <Pressable onPress={goSell} style={{ alignSelf: "flex-start", marginTop: 16, backgroundColor: T.red, borderRadius: 16, paddingHorizontal: 18, height: 44, justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>📸  Sell now</Text>
            </Pressable>
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 5, flexDirection: "row" }}>
              {Array.from({ length: 11 }, (_, i) => <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? "#fff" : T.flagRed }} />)}
            </View>
          </LinearGradient>
        </View>

        <View style={{ paddingHorizontal: PAD }}>
          <Pressable onPress={() => router.navigate("/search")} style={{ height: 54, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: T.stroke, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text>🔍</Text><Text style={tx.lo}>Search phones, sofas, cars…</Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 14 }}>
          {categories.map((c) => (
            <Pressable key={c.id} style={{ width: 72, alignItems: "center" }} onPress={() => router.push(`/category/${c.id}`)}>
              <LinearGradient colors={[c.color, T.ink2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 62, height: 62, borderRadius: 22, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 28 }}>{c.emoji}</Text>
              </LinearGradient>
              <Text style={[tx.tiny, { marginTop: 6, color: T.mid }]} numberOfLines={1}>{c.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {rich && fresh.length > 0 && (<>
          <SectionHeader title="🔥 Fresh today" action="See all" onAction={() => router.navigate("/search")} />
          <ListingCarousel list={fresh} />
        </>)}
        {rich && user && near.length > 0 && (<>
          <SectionHeader title={`📍 Near you in ${user.county}`} />
          <ListingGrid list={near.slice(0, 4)} />
        </>)}
        {rich && deals.length > 0 && (<>
          <SectionHeader title={`💸 Deals under ${R.money(50)}`} />
          <ListingCarousel list={deals} />
        </>)}

        <Pressable style={{ paddingHorizontal: PAD }} onPress={() => router.push("/safety")}>
          <Glass hl><Row gap={12}>
            <Text style={{ fontSize: 30 }}>🛡️</Text>
            <View style={{ flex: 1 }}><Text style={tx.md}>Trade safely</Text><Text style={tx.small}>Meet in busy public places, check the item before you pay, never send money first.</Text></View>
            <Text style={{ color: T.mid, fontSize: 24 }}>›</Text>
          </Row></Glass>
        </Pressable>

        <SectionHeader title={rich ? `🛍️ Everything for sale (${all.length})` : "🔥 Latest on RackIt"} />
        <ListingGrid list={all} />
        {!rich && (
          <Pressable style={{ paddingHorizontal: PAD }} onPress={goSell}>
            <Glass hl><Row gap={14}>
              <TagLogo size={56} />
              <View style={{ flex: 1 }}><Text style={tx.md}>Be one of the first sellers</Text><Text style={tx.small}>RackIt is new in Liberia. Post your items now and get seen first.</Text></View>
              <Text style={{ color: T.mid, fontSize: 24 }}>›</Text>
            </Row></Glass>
          </Pressable>
        )}
      </ScrollView>
    </Screen>
  );
}
