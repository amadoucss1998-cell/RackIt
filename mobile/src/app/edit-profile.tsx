import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { R, useStore } from "../lib/store";
import { counties } from "../lib/seed";
import { BottomBar, Chip, ChipFlow, Field, FieldLabel, GradButton, Screen, TopBar, tx } from "../components/ui";

export default function EditProfile() {
  useStore();
  const user = R.currentUser;
  const [name, setName] = useState(user?.name ?? "");
  const [county, setCounty] = useState(user?.county ?? "Montserrado");
  const [area, setArea] = useState(user?.area ?? "");
  return (
    <Screen>
      <TopBar title="Edit profile" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
          <Field value={name} onChange={(v) => setName(v.slice(0, 40))} label="Full name" autoCapitalize="words" />
          <FieldLabel>County</FieldLabel>
          <ChipFlow>{counties.map((c) => <Chip key={c} label={c} on={county === c} onPress={() => setCounty(c)} />)}</ChipFlow>
          <Field value={area} onChange={(v) => setArea(v.slice(0, 40))} label="Town / community" autoCapitalize="words" />
          <Text style={tx.label}>Phone: {user?.phone}</Text>
        </ScrollView>
        <BottomBar><GradButton disabled={!name.trim()} onPress={() => { R.updateProfile(name, county, area); router.back(); }}>Save</GradButton></BottomBar>
      </KeyboardAvoidingView>
    </Screen>
  );
}
