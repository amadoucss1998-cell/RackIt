import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { R, useStore } from "../../lib/store";
import { ChipRow, EmptyState, GradButton, ListingGrid, PAD, SORTS, Screen, TopBar, tx } from "../../components/ui";

export default function Category() {
  useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = R.category(id);
  const [sort, setSort] = useState("Newest");
  const list = R.search("", id, null, null, null, null, sort);
  return (
    <Screen>
      <TopBar title={`${c.emoji} ${c.name}`} />
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
        <ChipRow options={SORTS} selected={sort} onSelect={setSort} />
        <Text style={[tx.small, { paddingHorizontal: PAD }]}>{list.length} item(s)</Text>
        {list.length === 0 && (<>
          <EmptyState emoji={c.emoji} title="Nothing here yet" subtitle={`Be the first to sell something in ${c.name}.`} />
          <View style={{ paddingHorizontal: PAD }}><GradButton onPress={() => router.push("/sell")}>{`Sell in ${c.name}`}</GradButton></View>
        </>)}
        <ListingGrid list={list} />
      </ScrollView>
    </Screen>
  );
}
