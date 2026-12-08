import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { R, useStore } from "../../lib/store";
import { categories, conditions, counties } from "../../lib/seed";
import { SORTS, Chip, ChipFlow, ChipRow, EmptyState, Field, FieldLabel, ListingGrid, PAD, Row, Screen, T, tx } from "../../components/ui";



export default function Search() {
  useStore();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [county, setCounty] = useState("All counties");
  const [cond, setCond] = useState("Any condition");
  const [sort, setSort] = useState("Newest");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const num = (v: string) => (v ? R.toUsd(parseInt(v, 10)) : null);
  const results = R.search(query, cat === "all" ? null : cat, county === "All counties" ? null : county,
    cond === "Any condition" ? null : cond, num(min), num(max), sort);
  const active = [cat !== "all", county !== "All counties", cond !== "Any condition", !!min, !!max].filter(Boolean).length;
  const catLabels = ["All", ...categories.map((c) => `${c.emoji} ${c.name}`)];
  const catIds = ["all", ...categories.map((c) => c.id)];

  useEffect(() => {
    const t = setTimeout(() => query.trim() && R.rememberSearch(query), 1500);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110, gap: 12 }}>
        <Text style={[tx.h2, { paddingHorizontal: PAD }]}>Search</Text>
        <Row style={{ paddingHorizontal: PAD, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}><Field value={query} onChange={(v) => setQuery(v.slice(0, 60))} label="What are you looking for?" placeholder="🔍  Phones, sofas, cars…" /></View>
          <Pressable accessibilityLabel="Filters" onPress={() => setShowFilters(!showFilters)} style={{ width: 56, height: 56, borderRadius: 16, overflow: "hidden" }}>
            <LinearGradient colors={showFilters || active ? [T.blue, T.red] : ["rgba(255,255,255,0.08)", "rgba(255,255,255,0.08)"]} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 18, color: "#fff", fontWeight: "800" }}>⚙️{active > 0 ? active : ""}</Text>
            </LinearGradient>
          </Pressable>
        </Row>
        {!query.trim() && R.state.recentSearches.length > 0 && (
          <View style={{ paddingHorizontal: PAD, gap: 8 }}>
            <Row><Text style={[tx.small, { flex: 1, fontWeight: "700" }]}>Recent searches</Text><Pressable onPress={() => R.clearSearches()}><Text style={{ color: T.redLight, fontWeight: "700" }}>Clear</Text></Pressable></Row>
            <ChipFlow>{R.state.recentSearches.map((r) => <Chip key={r} label={`🕘 ${r}`} on={false} onPress={() => setQuery(r)} />)}</ChipFlow>
          </View>
        )}
        {showFilters && (
          <View style={{ gap: 10 }}>
            <View style={{ paddingHorizontal: PAD }}><FieldLabel>Category</FieldLabel></View>
            <ChipRow options={catLabels} selected={catLabels[Math.max(0, catIds.indexOf(cat))]} onSelect={(l) => setCat(catIds[catLabels.indexOf(l)])} />
            <View style={{ paddingHorizontal: PAD }}><FieldLabel>County</FieldLabel></View>
            <ChipRow options={["All counties", ...counties]} selected={county} onSelect={setCounty} />
            <View style={{ paddingHorizontal: PAD }}><FieldLabel>Condition</FieldLabel></View>
            <ChipRow options={["Any condition", ...conditions]} selected={cond} onSelect={setCond} />
            <Row style={{ paddingHorizontal: PAD }}>
              <View style={{ flex: 1 }}><Field value={min} onChange={(v) => setMin(v.replace(/\D/g, "").slice(0, 8))} label={`Min (${R.moneySymbol()})`} keyboard="number-pad" /></View>
              <View style={{ flex: 1 }}><Field value={max} onChange={(v) => setMax(v.replace(/\D/g, "").slice(0, 8))} label={`Max (${R.moneySymbol()})`} keyboard="number-pad" /></View>
            </Row>
            {active > 0 && (
              <Pressable style={{ paddingHorizontal: PAD }} onPress={() => { setCat("all"); setCounty("All counties"); setCond("Any condition"); setMin(""); setMax(""); }}>
                <Text style={{ color: T.redLight, fontWeight: "700" }}>Reset filters</Text>
              </Pressable>
            )}
          </View>
        )}
        <ChipRow options={SORTS} selected={sort} onSelect={setSort} />
        <Text style={[tx.small, { paddingHorizontal: PAD }]}>{results.length} item{results.length === 1 ? "" : "s"} found</Text>
        {results.length === 0 && <EmptyState emoji="🔍" title="Nothing found" subtitle="Try another word or remove some filters." />}
        <ListingGrid list={results} />
      </ScrollView>
    </Screen>
  );
}
