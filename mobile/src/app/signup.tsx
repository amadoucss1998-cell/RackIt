import { useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { R } from "../lib/store";
import { counties } from "../lib/seed";
import { Picked, pickImages } from "../lib/photos";
import { TERMS_URL, Avatar, Chip, ChipFlow, ErrorText, Field, FieldLabel, GradButton, Row, Screen, SecurityQuestionPicker, T, TopBar, phoneFilter, tx } from "../components/ui";

export default function SignUp() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [county, setCounty] = useState("Montserrado");
  const [area, setArea] = useState("");
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    const err = !name.trim() ? "Please enter your name"
      : phone.replace(/\D/g, "").length < 7 ? "Please enter a valid phone number"
        : pin.length < 8 ? "Password must be at least 8 characters"
          : pin !== pin2 ? "The two passwords don't match"
            : !question ? "Please choose a security question"
              : answer.trim().length < 2 ? "Please answer your security question"
                : !agree ? "Please accept the community rules" : null;
    if (err) return setError(err);
    setBusy(true);
    const e = await R.signUp(name, phone, pin, county, area, photo, question, answer);
    setBusy(false);
    setError(e);
  };
  return (
    <Screen>
      <TopBar title="Create account" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 60 }}>
          <Row gap={16}>
            <Pressable onPress={async () => { const p = await pickImages(); if (p[0]) setPhoto(p[0]); }}>
              <Avatar name={name || "+"} size={84} photo={photo?.uri} ring />
              <View style={{ position: "absolute", right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: T.red, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }}>+</Text>
              </View>
            </Pressable>
            <View style={{ flex: 1 }}><Text style={tx.md}>Profile photo</Text><Text style={tx.small}>Buyers trust sellers with a photo</Text></View>
          </Row>
          <Field value={name} onChange={(v) => { setName(v.slice(0, 40)); setError(null); }} label="Full name" placeholder="e.g. Musu Kollie" autoCapitalize="words" />
          <Field value={phone} onChange={(v) => { setPhone(phoneFilter(v)); setError(null); }} label="Phone / WhatsApp" placeholder="0770 123 456" keyboard="phone-pad" />
          <Field value={pin} onChange={(v) => { setPin(v); setError(null); }} label="Create a password (8+ characters)" secure />
          <Field value={pin2} onChange={(v) => { setPin2(v); setError(null); }} label="Confirm password" secure />
          <FieldLabel>Your county</FieldLabel>
          <ChipFlow>{counties.map((c) => <Chip key={c} label={c} on={county === c} onPress={() => setCounty(c)} />)}</ChipFlow>
          <Field value={area} onChange={(v) => setArea(v.slice(0, 40))} label="Town / community" placeholder="e.g. Sinkor, Paynesville, Kakata" autoCapitalize="words" />
          <SecurityQuestionPicker question={question} answer={answer} onQuestion={(q) => { setQuestion(q); setError(null); }} onAnswer={(a) => { setAnswer(a); setError(null); }} />
          <Pressable onPress={() => { setAgree(!agree); setError(null); }} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start", marginTop: 4 }}>
            <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: agree ? T.red : T.stroke, backgroundColor: agree ? T.red : "transparent", alignItems: "center", justifyContent: "center" }}>
              {agree && <Text style={{ color: "#fff", fontWeight: "900" }}>✓</Text>}
            </View>
            <Text style={[tx.small, { flex: 1 }]}>
              I agree to the <Text style={{ color: T.redLight, fontWeight: "700" }} onPress={() => Linking.openURL(TERMS_URL)}>Terms & community rules</Text>: no fake, stolen, illegal or offensive items, and no abuse of other users. Offending listings and accounts are removed.
            </Text>
          </Pressable>
          <ErrorText error={error} />
          <GradButton disabled={busy} onPress={submit}>{busy ? "Creating account…" : "Create account"}</GradButton>
          <Row style={{ justifyContent: "center" }} gap={4}>
            <Text style={tx.body}>Have an account?</Text>
            <Pressable onPress={() => router.replace("/login")}><Text style={{ color: T.redLight, fontWeight: "700" }}>Log in</Text></Pressable>
          </Row>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
