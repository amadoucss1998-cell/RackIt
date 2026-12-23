import { useEffect, useRef, useState } from "react";
import { Animated, Text, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { R, useStore } from "../lib/store";
import { Backdrop, Flag, T, TagLogo, ToastHost, Wordmark, tx } from "../components/ui";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Splash({ onDone }: { onDone: () => void }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    Animated.spring(a, { toValue: 1, friction: 6, useNativeDriver: true }).start();
    const t = setTimeout(onDone, 1800);
    return () => clearTimeout(t);
  }, [a, onDone]);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: T.ink }}>
      <Backdrop />
      <Animated.View style={{ alignItems: "center", opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
        <TagLogo size={150} />
        <View style={{ height: 14 }} />
        <Wordmark size={52} />
        <View style={{ height: 8 }} />
        <Flag w={66} h={36} />
        <Text style={[tx.md, { color: T.mid, marginTop: 10, fontWeight: "600" }]}>Buy & sell anything in Liberia 🇱🇷</Text>
      </Animated.View>
    </View>
  );
}

function NotConnected() {
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: T.ink, alignItems: "center", justifyContent: "center", padding: 32, gap: 12 }}>
      <Text style={{ fontSize: 56 }}>🔌</Text>
      <Text style={tx.h3}>RackIt is almost live</Text>
      <Text style={[tx.body, { textAlign: "center" }]}>The database isn't connected in this build. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then rebuild.</Text>
    </View>
  );
}

export default function RootLayout() {
  useStore();
  const [splashDone, setSplashDone] = useState(false);
  let body: React.ReactNode;
  if (!R.cloud) body = <NotConnected />;
  else if (!splashDone || !R.ready) body = <Splash onDone={() => setSplashDone(true)} />;
  else {
    const user = R.currentUser;
    const onboarded = R.state.onboarded;
    body = (
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: T.ink }, animation: "slide_from_right" }}>
        {/* Anyone can browse; an account is only needed to sell, chat, save or report. */}
        <Stack.Protected guard={!!user || onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen name="listing/[id]" />
          <Stack.Screen name="seller/[id]" />
          <Stack.Screen name="category/[id]" />
          <Stack.Screen name="safety" />
          <Stack.Screen name="blocked" />
        </Stack.Protected>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="sell" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="posted/[id]" options={{ animation: "fade", gestureEnabled: false }} />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="edit-profile" />
        </Stack.Protected>
        <Stack.Protected guard={!user && !onboarded}>
          <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
        </Stack.Protected>
        <Stack.Protected guard={!user && onboarded}>
          <Stack.Screen name="welcome" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot" />
        </Stack.Protected>
      </Stack>
    );
  }
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: T.ink }}>
        {body}
        <ToastHost />
      </View>
    </SafeAreaProvider>
  );
}
