import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { R } from "../lib/store";
import { ErrorText, Field, GradButton, Screen, T, TagLogo, TopBar, phoneFilter, tx } from "../components/ui";

export default function Login() {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => { setBusy(true); const e = await R.login(phone, pin); setBusy(false); setError(e); };
  return (
    <Screen>
      <TopBar title="" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
          <TagLogo size={72} />
          <Text style={tx.h1}>Welcome back 👋🏾</Text>
          <Text style={tx.body}>Log in with your phone number and password.</Text>
          <Field value={phone} onChange={(v) => { setPhone(phoneFilter(v)); setError(null); }} label="Phone number" placeholder="0770 123 456" keyboard="phone-pad" />
          <Field value={pin} onChange={(v) => { setPin(v); setError(null); }} label="Password" secure />
          <ErrorText error={error} />
          <GradButton disabled={busy || phone.length < 7 || pin.length < 1} onPress={submit}>{busy ? "Logging in…" : "Log in"}</GradButton>
          <Pressable onPress={() => router.push("/forgot")} style={{ alignSelf: "center", padding: 8 }}>
            <Text style={{ color: T.redLight, fontWeight: "700" }}>Forgot password?</Text>
          </Pressable>
          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 4 }}>
            <Text style={tx.body}>New to RackIt?</Text>
            <Pressable accessibilityRole="button" onPress={() => router.replace("/signup")} style={{ padding: 8 }}>
              <Text style={{ color: T.redLight, fontWeight: "700" }}>Create an account</Text>
            </Pressable>
          </View>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
