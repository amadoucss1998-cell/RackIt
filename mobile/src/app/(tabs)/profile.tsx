import { useEffect, useState } from "react";
import { getPrefs, PushPrefs, registerPush, setPrefs } from "../../lib/push";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { R, useStore } from "../../lib/store";
import { deletePhoto, pickImages, upload } from "../../lib/photos";
import {
  PRIVACY_URL, TERMS_URL, Avatar, CurrencyToggle, Dialog, EmptyState, Field, Glass, GhostButton, GradButton, ListingGrid, PAD, RatingStars, Row, Screen,
  SectionHeader, Segmented, SecurityQuestionPicker, T, ToggleCard, toast, tx,
} from "../../components/ui";


export default function Profile() {
  useStore();
  const insets = useSafeAreaInsets();
  const user = R.currentUser;
  const [seg, setSeg] = useState(0);
  const [dialog, setDialog] = useState<string | null>(null);
  const [secQ, setSecQ] = useState("");
  const [secA, setSecA] = useState("");
  const [secErr, setSecErr] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState(String(R.state.lrdRate));
  const [delText, setDelText] = useState("");
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefsState] = useState<PushPrefs>({ on: false, messages: true, listings: true });
  useEffect(() => { getPrefs().then(setPrefsState).catch(() => {}); }, [dialog]);
  if (!user) return <GuestProfile />;
  const mine = R.myListings();
  const active = mine.filter((l) => l.status === "Active");
  const sold = mine.filter((l) => l.status === "Sold");
  const saved = R.myFavorites();
  const [rating, count] = R.sellerRating(user.id);
  const list = seg === 0 ? active : seg === 1 ? sold : saved;

  const changePhoto = async () => {
    const p = await pickImages();
    if (!p[0]) return;
    const url = await upload(p[0]);
    if (!url) return;
    if (user.photo) deletePhoto(user.photo);
    R.setProfilePhoto(url);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110, gap: 16 }}>
        <Row style={{ paddingHorizontal: PAD }}><Text style={[tx.h2, { flex: 1 }]}>Profile</Text><CurrencyToggle /></Row>
        <View style={{ paddingHorizontal: PAD }}>
          <Glass hl style={{ padding: 20 }}>
            <Row gap={16}>
              <Pressable onPress={changePhoto} accessibilityLabel="Change photo">
                <Avatar name={user.name} size={84} photo={user.photo} ring />
                <View style={{ position: "absolute", right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: T.red, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 13 }}>✏️</Text></View>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={tx.h3}>{user.name}</Text>
                <Text style={tx.small}>📍 {user.area}, {user.county}</Text>
                <View style={{ marginTop: 4 }}><RatingStars rating={rating} count={count} /></View>
              </View>
            </Row>
            <Row style={{ marginTop: 14 }}>
              <GhostButton sm style={{ flex: 1 }} onPress={() => router.push(`/seller/${user.id}`)}>👀 My shop</GhostButton>
              <GradButton sm style={{ flex: 1 }} onPress={() => router.push("/sell")}>📸 Sell</GradButton>
            </Row>
          </Glass>
        </View>
        <Row style={{ paddingHorizontal: PAD }}>
          {([[active.length, "Selling"], [sold.length, "Sold"], [mine.reduce((a, l) => a + l.views, 0), "Views"]] as const).map(([v, t]) => (
            <Glass key={t} style={{ flex: 1, alignItems: "center", padding: 12 }}><Text style={[tx.h3, { fontSize: 22 }]}>{v}</Text><Text style={tx.tiny}>{t}</Text></Glass>
          ))}
        </Row>
        <View style={{ paddingHorizontal: PAD }}><Segmented options={[`Selling ${active.length}`, `Sold ${sold.length}`, `Saved ${saved.length}`]} selected={seg} onSelect={setSeg} /></View>
        {list.length === 0 && (
          seg === 0 ? <EmptyState emoji="📦" title="Nothing for sale yet" subtitle="Tap the + button to sell your first item. It's free!" />
            : seg === 1 ? <EmptyState emoji="🏷️" title="No sold items" subtitle="Mark an item as sold when the deal is done." />
              : <EmptyState emoji="❤️" title="No saved items" subtitle="Tap the heart on any item to save it for later." />
        )}
        <ListingGrid list={list} />
        <SectionHeader title="Settings" />
        <View style={{ paddingHorizontal: PAD }}>
          <Glass style={{ padding: 4 }}>
            <SettingRow emoji="✏️" title="Edit profile" subtitle="Name, county and town" onPress={() => router.push("/edit-profile")} />
            <SettingRow emoji="💱" title="Currency" subtitle={R.state.currency === "LRD" ? "Liberian dollar (L$)" : "US dollar ($)"} onPress={() => R.toggleCurrency()} />
            <SettingRow emoji="📈" title="Exchange rate" subtitle={`US$1 = L$${R.state.lrdRate}`} onPress={() => { setRateDraft(String(R.state.lrdRate)); setDialog("rate"); }} />
            <SettingRow emoji="🔔" title="Notifications" subtitle={prefs.on ? "On for new messages and listings" : "Get alerts for messages and new items"} onPress={() => setDialog("notif")} />
            <SettingRow emoji="🔑" title="Security question" subtitle="Used to reset a forgotten password" onPress={() => { setSecQ(""); setSecA(""); setSecErr(null); setDialog("security"); }} />
            <SettingRow emoji="🚫" title="Blocked users" subtitle={`${R.state.blocked.length} blocked`} onPress={() => router.push("/blocked")} />
            <SettingRow emoji="🛡️" title="Safety tips" subtitle="How to buy and sell safely" onPress={() => router.push("/safety")} />
          </Glass>
        </View>
        <View style={{ paddingHorizontal: PAD }}>
          <Glass style={{ padding: 4 }}>
            <SettingRow emoji="📄" title="Terms & community rules" subtitle="What's allowed on RackIt" onPress={() => Linking.openURL(TERMS_URL)} />
            <SettingRow emoji="🔒" title="Privacy policy" subtitle="What we collect and why" onPress={() => Linking.openURL(PRIVACY_URL)} />
            <SettingRow emoji="ℹ️" title="About RackIt" subtitle="Version 1.0 · Built by Freedom Studio" onPress={() => setDialog("about")} />
            <SettingRow emoji="🚪" title="Log out" subtitle="Log back in with your phone and password" danger onPress={() => setDialog("logout")} />
            <SettingRow emoji="🗑️" title="Delete account" subtitle="Permanently remove your account and data" danger onPress={() => { setDelText(""); setDialog("delete"); }} />
          </Glass>
        </View>
      </ScrollView>

      <Dialog visible={dialog === "rate"} title="Exchange rate" confirm="Save" onDismiss={() => setDialog(null)} onConfirm={() => { const v = parseInt(rateDraft, 10); if (v) R.updateRate(v); setDialog(null); }}>
        <Text style={tx.small}>How many Liberian dollars equal US$1? Prices are converted with this rate.</Text>
        <Field value={rateDraft} onChange={(v) => setRateDraft(v.replace(/\D/g, "").slice(0, 4))} label="L$ per US$1" keyboard="number-pad" />
      </Dialog>
      <Dialog visible={dialog === "about"} title="About RackIt" confirm="Close" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
        <Text style={tx.body}>RackIt is Liberia's marketplace for second-hand and used items. Sell what you don't need and buy for less from people near you.</Text>
        <Text style={tx.body}>Listings, chats and accounts are shared live with everyone on RackIt.</Text>
      </Dialog>
      <Dialog visible={dialog === "security"} title="Security question" confirm="Save" onDismiss={() => setDialog(null)} onConfirm={async () => {
        const err = !secQ ? "Please choose a question" : secA.trim().length < 2 ? "Please type an answer" : await R.setRecovery(secQ, secA);
        if (err) return setSecErr(err);
        setDialog(null);
        toast("Security question saved");
      }}>
        <SecurityQuestionPicker question={secQ} answer={secA} onQuestion={(q) => { setSecQ(q); setSecErr(null); }} onAnswer={(a) => { setSecA(a); setSecErr(null); }} />
        {secErr ? <Text style={{ color: T.redLight }}>{secErr}</Text> : null}
      </Dialog>
      <Dialog visible={dialog === "notif"} title="Notifications" confirm="Done" cancel={null} onDismiss={() => setDialog(null)} onConfirm={() => setDialog(null)}>
        {!prefs.on ? (<>
          <Text style={tx.body}>Get an alert when someone messages you or a new item is posted on RackIt.</Text>
          <GradButton disabled={busy} onPress={async () => {
            setBusy(true);
            const err = await registerPush(true);
            setBusy(false);
            if (err) return toast(err);
            setPrefsState(await getPrefs());
            toast("Notifications are on 🔔");
          }}>{busy ? "Turning on…" : "Turn on notifications"}</GradButton>
        </>) : (<>
          <ToggleCard emoji="💬" title="New messages" subtitle="When a buyer or seller writes to you" on={prefs.messages}
            onChange={(b) => { setPrefsState({ ...prefs, messages: b }); setPrefs({ messages: b }); }} />
          <ToggleCard emoji="🆕" title="New listings" subtitle="When someone posts a new item" on={prefs.listings}
            onChange={(b) => { setPrefsState({ ...prefs, listings: b }); setPrefs({ listings: b }); }} />
        </>)}
      </Dialog>
      <Dialog visible={dialog === "logout"} title="Log out?" confirm="Log out" onDismiss={() => setDialog(null)} onConfirm={() => { setDialog(null); R.logout(); }}>
        <Text style={tx.body}>You can still browse. You'll need your phone number and password to log back in.</Text>
      </Dialog>
      <Dialog visible={dialog === "delete"} danger title="Delete your account?" confirm={busy ? "Deleting…" : "Delete forever"} confirmDisabled={busy || delText.trim().toUpperCase() !== "DELETE"}
        onDismiss={() => setDialog(null)} onConfirm={async () => {
          setBusy(true);
          const err = await R.deleteAccount();
          setBusy(false);
          if (err) return toast(err);
          setDialog(null);
          toast("Your account has been deleted.");
        }}>
        <Text style={tx.body}>This removes your profile, all your listings and photos, your chats, saved items and reviews. It can't be undone.</Text>
        <Field value={delText} onChange={setDelText} label='Type DELETE to confirm' autoCapitalize="none" />
      </Dialog>
    </Screen>
  );
}

/** Profile tab for someone who hasn't logged in: the settings that work without an account. */
function GuestProfile() {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110, paddingHorizontal: PAD, gap: 16 }}>
        <Row><Text style={[tx.h2, { flex: 1 }]}>Profile</Text><CurrencyToggle /></Row>
        <Glass hl style={{ padding: 20, gap: 12 }}>
          <Text style={tx.h3}>You're browsing as a guest</Text>
          <Text style={tx.body}>Log in to sell, chat with sellers, make offers and save items.</Text>
          <GradButton onPress={() => router.push("/signup")}>Create free account</GradButton>
          <GhostButton onPress={() => router.push("/login")}>I already have an account</GhostButton>
        </Glass>
        <Glass style={{ padding: 4 }}>
          <SettingRow emoji="🚫" title="Blocked users" subtitle={`${R.state.blocked.length} blocked`} onPress={() => router.push("/blocked")} />
          <SettingRow emoji="🛡️" title="Safety tips" subtitle="How to buy and sell safely" onPress={() => router.push("/safety")} />
          <SettingRow emoji="📄" title="Terms & community rules" subtitle="What's allowed on RackIt" onPress={() => Linking.openURL(TERMS_URL)} />
          <SettingRow emoji="🔒" title="Privacy policy" subtitle="What we collect and why" onPress={() => Linking.openURL(PRIVACY_URL)} />
        </Glass>
      </ScrollView>
    </Screen>
  );
}

function SettingRow({ emoji, title, subtitle, danger, onPress }: { emoji: string; title: string; subtitle: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 18, backgroundColor: pressed ? "rgba(255,255,255,0.05)" : "transparent" })}>
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 18 }}>{emoji}</Text></View>
      <View style={{ flex: 1 }}><Text style={{ color: danger ? T.redLight : T.hi, fontWeight: "700", fontSize: 15 }}>{title}</Text><Text style={tx.small}>{subtitle}</Text></View>
      <Text style={{ color: T.lo, fontSize: 22 }}>›</Text>
    </Pressable>
  );
}
