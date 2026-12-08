import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text } from "react-native";
import { R } from "../lib/store";
import { ErrorText, Field, Glass, GradButton, Screen, TopBar, phoneFilter, toast, tx } from "../components/ui";

export default function Forgot() {
  const [phone, setPhone] = useState("");
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const findQuestion = async () => {
    setBusy(true);
    const [q, err] = await R.recoveryQuestion(phone);
    setBusy(false); setError(err); setQuestion(q);
  };
  const reset = async () => {
    const err = answer.trim().length < 2 ? "Please type your answer"
      : pw.length < 8 ? "Password must be at least 8 characters"
        : pw !== pw2 ? "The two passwords don't match" : null;
    if (err) return setError(err);
    setBusy(true);
    const e = await R.resetPassword(phone, answer, pw);
    setBusy(false); setError(e);
    if (!e) toast("Password changed. Welcome back!");
  };
  return (
    <Screen>
      <TopBar title="" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 60 }}>
          <Text style={{ fontSize: 56 }}>🔑</Text>
          <Text style={tx.h1}>Forgot password?</Text>
          {!question ? (<>
            <Text style={tx.body}>Enter the phone number you signed up with.</Text>
            <Field value={phone} onChange={(v) => { setPhone(phoneFilter(v)); setError(null); }} label="Phone number" placeholder="0770 123 456" keyboard="phone-pad" />
            <ErrorText error={error} />
            <GradButton disabled={busy || phone.replace(/\D/g, "").length < 7} onPress={findQuestion}>{busy ? "Checking…" : "Next"}</GradButton>
          </>) : (<>
            <Text style={tx.body}>Answer your security question, then choose a new password.</Text>
            <Glass><Text style={tx.md}>{question}</Text></Glass>
            <Field value={answer} onChange={(v) => { setAnswer(v.slice(0, 100)); setError(null); }} label="Your answer" />
            <Field value={pw} onChange={(v) => { setPw(v); setError(null); }} label="New password (8+ characters)" secure />
            <Field value={pw2} onChange={(v) => { setPw2(v); setError(null); }} label="Confirm new password" secure />
            <ErrorText error={error} />
            <GradButton disabled={busy} onPress={reset}>{busy ? "Saving…" : "Reset password"}</GradButton>
            <Pressable onPress={() => { setQuestion(null); setError(null); }} style={{ alignSelf: "center", padding: 8 }}><Text style={tx.lo}>Use a different number</Text></Pressable>
          </>)}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
