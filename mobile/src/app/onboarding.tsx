import { useRef, useState } from "react";
import { Dimensions, FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { R } from "../lib/store";
import { GradButton, Row, Screen, T, TagLogo, Wordmark, tx } from "../components/ui";

const W = Dimensions.get("window").width;
const pages = [
  { art: "tag", title: "Sell what you\ndon't need", body: "Snap a photo, set your price and post in under a minute. It's free." },
  { art: "🛍️", title: "Buy for less,\nright near you", body: "Phones, furniture, cars, clothes and more from people in your county." },
  { art: "🤝🏾", title: "Chat, meet,\ndeal safely", body: "Chat in the app, make offers, check seller reviews and meet in busy public places." },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList>(null);
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;
  const next = () => (last ? R.finishOnboarding() : list.current?.scrollToIndex({ index: page + 1 }));
  return (
    <Screen style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <Row style={{ paddingHorizontal: 24 }} gap={6}>
        <TagLogo size={32} />
        <View style={{ flex: 1 }}><Wordmark size={22} /></View>
        <Pressable onPress={() => R.finishOnboarding()} hitSlop={10}><Text style={[tx.body, { fontWeight: "600" }]}>Skip</Text></Pressable>
      </Row>
      <FlatList
        ref={list} data={pages} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(p) => p.title}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / W))}
        renderItem={({ item }) => (
          <View style={{ width: W, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 }}>
            <View style={{ width: 250, height: 250, borderRadius: 125, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(225,29,60,0.14)", borderWidth: 3, borderColor: "rgba(29,78,216,0.6)" }}>
              {item.art === "tag" ? <TagLogo size={190} /> : <Text style={{ fontSize: 110 }}>{item.art}</Text>}
            </View>
            <Text style={{ color: T.hi, fontSize: 34, lineHeight: 40, fontWeight: "800", textAlign: "center", marginTop: 28 }}>{item.title}</Text>
            <Text style={[tx.body, { textAlign: "center", marginTop: 14, fontSize: 16.5, lineHeight: 24 }]}>{item.body}</Text>
          </View>
        )}
      />
      <Row style={{ justifyContent: "center", paddingVertical: 18 }} gap={8}>
        {pages.map((_, i) => <View key={i} style={{ width: i === page ? 26 : 8, height: 8, borderRadius: 4, backgroundColor: i === page ? T.red : "rgba(255,255,255,0.3)" }} />)}
      </Row>
      <View style={{ paddingHorizontal: 24 }}><GradButton onPress={next}>{last ? "Get started" : "Next"}</GradButton></View>
    </Screen>
  );
}
