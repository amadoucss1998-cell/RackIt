import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { listenTaps, registerPush } from "../../lib/push";
import { router } from "expo-router";
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { R, useStore } from "../../lib/store";
import { T, tap } from "../../components/ui";

const ICONS: Record<string, [string, string]> = {
  index: ["🏠", "Home"], search: ["🔍", "Search"], chats: ["💬", "Chats"], profile: ["👤", "Profile"],
};

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  useStore();
  const insets = useSafeAreaInsets();
  const unread = R.totalUnread();
  const item = (route: { key: string; name: string }, i: number) => {
    const on = state.index === i;
    const [icon, label] = ICONS[route.name] ?? ["•", route.name];
    const badge = route.name === "chats" ? unread : 0;
    return (
      <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}
        onPress={() => { tap(); if (!on) navigateToTab(route.key); }} style={{ flex: 1, alignItems: "center", gap: 2 }}>
        <View style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 14, backgroundColor: on ? "rgba(225,29,60,0.22)" : "transparent" }}>
          <Text style={{ fontSize: 20, opacity: on ? 1 : 0.6 }}>{icon}</Text>
          {badge > 0 && (
            <View style={{ position: "absolute", right: 4, top: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: T.red, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
              <Text style={{ color: "#fff", fontSize: 10.5, fontWeight: "800" }}>{badge > 9 ? "9+" : badge}</Text>
            </View>
          )}
        </View>
        <Text style={{ fontSize: 11.5, fontWeight: on ? "800" : "600", color: on ? T.hi : T.lo }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ position: "absolute", left: 12, right: 12, bottom: Math.max(insets.bottom, 10), height: 68, borderRadius: 26, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(10,21,52,0.97)", borderWidth: 1, borderColor: T.stroke }}>
      {state.routes.slice(0, 2).map((r, i) => item(r, i))}
      <Pressable accessibilityLabel="Sell an item" onPress={() => { tap(); router.push("/sell"); }} style={{ width: 66, alignItems: "center", marginTop: -30 }}>
        <LinearGradient colors={[T.blue, T.red]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", borderWidth: 4, borderColor: T.ink }}>
          <Text style={{ color: "#fff", fontSize: 30, fontWeight: "600", marginTop: -2 }}>+</Text>
        </LinearGradient>
      </Pressable>
      {state.routes.slice(2).map((r, i) => item(r, i + 2))}
    </View>
  );
}

export default function TabsLayout() {
  // Notifications: link this phone to the account (asks for permission the first time) and open tapped notifications.
  useEffect(() => {
    registerPush(true).catch(() => {});
    return listenTaps((url) => router.push(url as never));
  }, []);
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: T.ink } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
