// Shared UI pieces, matching the RackIt Android/web design: navy background, Liberian flag red + blue,
// white text, mint for money, gold for ratings.
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, Dimensions, KeyboardTypeOptions, Linking, Modal, Pressable, ScrollView, StyleProp, StyleSheet,
  Switch, Text, TextInput, TextStyle, View, ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Svg, { Circle, ClipPath, Defs, G, Path, Polygon, Rect } from "react-native-svg";
import { R, useStore } from "../lib/store";
import { Listing } from "../lib/seed";
import { pickImages, upload } from "../lib/photos";
import { setToastHandler, toast } from "../lib/notify";

export { toast };

// ---------- theme ----------
export const T = {
  ink: "#040a1e", ink2: "#0a1534", ink3: "#122048",
  flagBlue: "#002868", flagRed: "#bf0a30",
  blue: "#1d4ed8", blueLight: "#7fa2ff", red: "#e11d3c", redLight: "#ff6b80",
  mint: "#2dd4bf", sky: "#38bdf8", amber: "#f59e0b",
  hi: "#f8f8fc", mid: "rgba(255,255,255,0.9)", lo: "rgba(255,255,255,0.72)",
  stroke: "rgba(255,255,255,0.14)", glass: "rgba(255,255,255,0.07)",
};
export const PAD = 20;

export const tx = StyleSheet.create({
  h1: { color: T.hi, fontSize: 32, fontWeight: "800", lineHeight: 38 },
  h2: { color: T.hi, fontSize: 28, fontWeight: "800" },
  h3: { color: T.hi, fontSize: 22, fontWeight: "800" },
  lg: { color: T.hi, fontSize: 18, fontWeight: "700" },
  md: { color: T.hi, fontSize: 16, fontWeight: "700" },
  body: { color: T.mid, fontSize: 15, lineHeight: 22 },
  small: { color: T.mid, fontSize: 13, lineHeight: 18 },
  tiny: { color: T.lo, fontSize: 11.5 },
  label: { color: T.lo, fontSize: 12.5, fontWeight: "600" },
  lo: { color: T.lo },
  mint: { color: T.mint },
  red: { color: T.redLight },
});

/** Where the person is, and the item or seller page to go back to once they've logged in. */
export const nav: { path: string; returnTo: string | null } = { path: "/", returnTo: null };

/** True when logged in. Otherwise opens the log in / sign up screen, which says why, and returns false. */
export function needAccount(why: string): boolean {
  if (R.currentUser) return true;
  nav.returnTo = /^\/(listing|seller)\//.test(nav.path) ? nav.path : null;
  router.push({ pathname: "/welcome", params: { why } });
  return false;
}
export const goSell = () => { if (needAccount("to sell your item")) router.push("/sell"); };

export const tap = () => Haptics.selectionAsync().catch(() => {});

// ---------- layout ----------
/** Navy background with soft flag-coloured glows. */
export function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: T.ink }]} />
      <View style={{ position: "absolute", width: 380, height: 380, borderRadius: 190, top: -160, left: -140, backgroundColor: "rgba(29,78,216,0.22)" }} />
      <View style={{ position: "absolute", width: 340, height: 340, borderRadius: 170, top: 260, right: -170, backgroundColor: "rgba(225,29,60,0.14)" }} />
    </View>
  );
}

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: T.ink }, style]}><Backdrop />{children}</View>;
}

export function TopBar({ title, right, onBack }: { title: string; right?: React.ReactNode; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 14, paddingBottom: 8, flexDirection: "row", alignItems: "center", gap: 10 }}>
      <CircleBtn label="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))}><Text style={{ color: T.hi, fontSize: 22 }}>‹</Text></CircleBtn>
      <Text style={[tx.lg, { flex: 1 }]} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

export function BottomBar({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingHorizontal: PAD, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12), backgroundColor: "rgba(4,10,30,0.96)", borderTopWidth: 1, borderTopColor: T.stroke }}>
      {children}
    </View>
  );
}

export const Row = ({ children, style, gap = 10 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => (
  <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>
);

export function Glass({ children, style, hl }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; hl?: boolean }) {
  return (
    <View style={[{ borderRadius: 22, padding: 16, backgroundColor: T.glass, borderWidth: 1, borderColor: hl ? "rgba(225,29,60,0.45)" : T.stroke }, style]}>
      {children}
    </View>
  );
}

// ---------- brand ----------
/** The RackIt logo: a price tag wearing the Liberian flag. */
export function TagLogo({ size = 72 }: { size?: number }) {
  const tag = "M10 50 L32 26 Q34 24 37 24 L84 24 Q90 24 90 30 L90 70 Q90 76 84 76 L37 76 Q34 76 32 74 Z";
  const stripes = [24, 33.45, 42.91, 52.37, 61.82, 71.28];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs><ClipPath id="tagclip"><Path d={tag} /></ClipPath></Defs>
      <G rotation={-18} origin="50,50">
        <Path d="M27 50 C 18 40, 14 22, 22 10" fill="none" stroke="#f4d58d" strokeWidth={2.4} strokeLinecap="round" />
        <G clipPath="url(#tagclip)">
          <Rect x={0} y={24} width={100} height={52} fill="#fff" />
          {stripes.map((y) => <Rect key={y} x={0} y={y} width={100} height={4.73} fill="#bf0a30" />)}
          <Rect x={39} y={24} width={24} height={23.6} fill="#002868" />
          <Path fill="#fff" d="M51 28.6 L53.5 34.5 L59.6 34.9 L54.9 38.8 L56.4 44.8 L51 41.5 L45.6 44.8 L47.1 38.8 L42.4 34.9 L48.5 34.5 Z" />
        </G>
        <Path d={tag} fill="none" stroke="#fff" strokeWidth={2.6} strokeLinejoin="round" />
        <Circle cx={27} cy={50} r={4.6} fill="#0a1534" stroke="#fff" strokeWidth={2} />
      </G>
    </Svg>
  );
}

export function Wordmark({ size = 44 }: { size?: number }) {
  return (
    <Text style={{ fontSize: size, fontWeight: "800", letterSpacing: -0.5 }}>
      <Text style={{ color: "#fff" }}>Rack</Text><Text style={{ color: T.redLight }}>It</Text>
    </Text>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");
}

export function Flag({ w = 26, h = 15 }: { w?: number; h?: number }) {
  const sh = h / 11;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {Array.from({ length: 11 }, (_, i) => <Rect key={i} x={0} y={i * sh} width={w} height={sh + 0.2} fill={i % 2 ? "#fff" : "#bf0a30"} />)}
      <Rect x={0} y={0} width={sh * 5} height={sh * 5} fill="#002868" />
      <Polygon points={starPoints(sh * 2.5, sh * 2.6, sh * 1.9, sh * 0.75)} fill="#fff" />
    </Svg>
  );
}

// ---------- controls ----------
// Button labels may arrive as several pieces ("🚩 Report " + name); join plain text so it always renders inside <Text>.
function labelText(children: React.ReactNode): string | null {
  const parts = React.Children.toArray(children);
  if (parts.length === 0) return null;
  return parts.every((c) => typeof c === "string" || typeof c === "number") ? parts.join("") : null;
}

export function GradButton({ children, onPress, disabled, sm, style }: {
  children: React.ReactNode; onPress?: () => void; disabled?: boolean; sm?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable disabled={disabled} onPress={() => { tap(); onPress?.(); }} style={({ pressed }) => [{ opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      <LinearGradient colors={[T.blue, T.red]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ height: sm ? 44 : 56, borderRadius: sm ? 14 : 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 }}>
        {labelText(children) != null ? <Text style={{ color: "#fff", fontWeight: "800", fontSize: sm ? 14 : 16 }}>{labelText(children)}</Text> : children}
      </LinearGradient>
    </Pressable>
  );
}

export function GhostButton({ children, onPress, sm, style, color }: {
  children: React.ReactNode; onPress?: () => void; sm?: boolean; style?: StyleProp<ViewStyle>; color?: string;
}) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} style={({ pressed }) => [{
      height: sm ? 44 : 56, borderRadius: sm ? 14 : 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 14,
      backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: T.stroke, transform: [{ scale: pressed ? 0.97 : 1 }],
    }, style]}>
      {labelText(children) != null ? <Text style={{ color: color ?? T.hi, fontWeight: "700", fontSize: sm ? 14 : 15 }}>{labelText(children)}</Text> : children}
    </Pressable>
  );
}

export function CircleBtn({ children, onPress, label }: { children: React.ReactNode; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={() => { tap(); onPress(); }} hitSlop={6}
      style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: T.stroke, transform: [{ scale: pressed ? 0.92 : 1 }] })}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={{ borderRadius: 999, overflow: "hidden" }}>
      {on
        ? <LinearGradient colors={[T.blue, T.red]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={chipStyle}><Text style={chipText}>{label}</Text></LinearGradient>
        : <View style={[chipStyle, { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: T.stroke }]}><Text style={[chipText, { color: T.mid }]}>{label}</Text></View>}
    </Pressable>
  );
}
const chipStyle: ViewStyle = { paddingHorizontal: 14, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 999 };
const chipText: TextStyle = { color: "#fff", fontWeight: "700", fontSize: 13.5 };

export function ChipRow({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (s: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
      {options.map((o) => <Chip key={o} label={o} on={o === selected} onPress={() => onSelect(o)} />)}
    </ScrollView>
  );
}

export function ChipFlow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;
}

export function Segmented({ options, selected, onSelect }: { options: string[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <View style={{ flexDirection: "row", backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 16, padding: 4 }}>
      {options.map((o, i) => (
        <Pressable key={o} onPress={() => { tap(); onSelect(i); }} style={{ flex: 1, height: 40, borderRadius: 12, overflow: "hidden" }}>
          {i === selected
            ? <LinearGradient colors={[T.blue, T.red]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><Text style={chipText}>{o}</Text></LinearGradient>
            : <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><Text style={[chipText, { color: T.lo }]}>{o}</Text></View>}
        </Pressable>
      ))}
    </View>
  );
}

export function CurrencyToggle() {
  useStore();
  return (
    <Pressable onPress={() => { tap(); R.toggleCurrency(); }} style={{ height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: T.stroke, justifyContent: "center" }}>
      <Text style={{ color: T.hi, fontWeight: "800", fontSize: 13 }}>{R.state.currency === "LRD" ? "L$ ⇄ US$" : "US$ ⇄ L$"}</Text>
    </Pressable>
  );
}

export function ToggleCard({ emoji, title, subtitle, on, onChange }: { emoji: string; title: string; subtitle: string; on: boolean; onChange: (b: boolean) => void }) {
  return (
    <Glass>
      <Row gap={12}>
        <Text style={{ fontSize: 26 }}>{emoji}</Text>
        <View style={{ flex: 1 }}><Text style={tx.md}>{title}</Text><Text style={tx.small}>{subtitle}</Text></View>
        <Switch value={on} onValueChange={onChange} trackColor={{ true: T.red, false: "rgba(255,255,255,0.2)" }} thumbColor="#fff" />
      </Row>
    </Glass>
  );
}

export function Field({ value, onChange, label, placeholder, multiline, secure, keyboard, prefix, autoCapitalize }: {
  value: string; onChange: (v: string) => void; label: string; placeholder?: string; multiline?: boolean; secure?: boolean;
  keyboard?: KeyboardTypeOptions; prefix?: string; autoCapitalize?: "none" | "sentences" | "words";
}) {
  const [focus, setFocus] = useState(false);
  return (
    <View>
      <Text style={[tx.label, { marginBottom: 6 }]}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: multiline ? "flex-start" : "center", borderRadius: 16, borderWidth: 1.5, borderColor: focus ? T.blueLight : T.stroke, backgroundColor: "rgba(255,255,255,0.06)", paddingHorizontal: 14 }}>
        {prefix ? <Text style={{ color: T.mid, fontWeight: "700", marginRight: 6, fontSize: 16 }}>{prefix}</Text> : null}
        <TextInput
          value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="rgba(255,255,255,0.4)"
          multiline={multiline} secureTextEntry={secure} keyboardType={keyboard} autoCapitalize={autoCapitalize ?? (secure ? "none" : "sentences")}
          autoCorrect={!secure} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} keyboardAppearance="dark"
          style={{ flex: 1, color: T.hi, fontSize: 16, minHeight: multiline ? 110 : 52, paddingVertical: multiline ? 14 : 0, textAlignVertical: multiline ? "top" : "center" }}
        />
      </View>
    </View>
  );
}

export const FieldLabel = ({ children }: { children: React.ReactNode }) => <Text style={[tx.label, { marginTop: 4 }]}>{children}</Text>;
export const ErrorText = ({ error }: { error: string | null }) => (error ? <Text style={{ color: T.redLight, fontWeight: "700" }}>⚠️ {error}</Text> : null);

export function SectionHeader({ title, action, onAction }: { title: string; action?: string | null; onAction?: () => void }) {
  return (
    <Row style={{ paddingHorizontal: PAD }}>
      <Text style={[tx.lg, { flex: 1 }]}>{title}</Text>
      {action ? <Pressable onPress={onAction} hitSlop={8}><Text style={{ color: T.redLight, fontWeight: "700" }}>{action}</Text></Pressable> : null}
    </Row>
  );
}

export function EmptyState({ emoji, title, subtitle }: { emoji: string; title: string; subtitle: string }) {
  return (
    <View style={{ alignItems: "center", padding: 28, gap: 6 }}>
      <Text style={{ fontSize: 56 }}>{emoji}</Text>
      <Text style={tx.lg}>{title}</Text>
      <Text style={[tx.body, { textAlign: "center" }]}>{subtitle}</Text>
    </View>
  );
}

export function RatingStars({ rating, count }: { rating: number; count: number }) {
  if (!count) return <Text style={tx.tiny}>No reviews yet</Text>;
  const full = Math.round(rating);
  return (
    <Text style={{ fontSize: 13 }}>
      <Text style={{ color: T.amber }}>{"★".repeat(full)}</Text>
      <Text style={{ color: "rgba(255,255,255,0.25)" }}>{"★".repeat(5 - full)}</Text>
      <Text style={{ color: T.lo }}> {rating.toFixed(1)} ({count})</Text>
    </Text>
  );
}

export function StatusPill({ text, color }: { text: string; color: string }) {
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: color + "26", borderWidth: 1, borderColor: color + "66" }}>
      <Text style={{ color, fontWeight: "800", fontSize: 12 }}>{text}</Text>
    </View>
  );
}

const avatarColors = ["#1d4ed8", "#e11d3c", "#0ea5e9", "#8b5cf6", "#f59e0b", "#10b981"];
export function Avatar({ name, size = 52, photo, ring }: { name: string; size?: number; photo?: string | null; ring?: boolean }) {
  const initials = name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?";
  const bg = avatarColors[(name.charCodeAt(0) || 0) % avatarColors.length];
  const inner = photo
    ? <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" transition={150} />
    : <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#fff", fontWeight: "800", fontSize: size * 0.38 }}>{initials}</Text>
    </View>;
  if (!ring) return inner;
  return (
    <LinearGradient colors={[T.blue, T.red, "#fff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 3, borderRadius: size }}>
      <View style={{ padding: 2, borderRadius: size, backgroundColor: T.ink }}>{inner}</View>
    </LinearGradient>
  );
}

// ---------- dialogs & toast ----------
export function Dialog({ visible = true, title, children, confirm, onConfirm, onDismiss, confirmDisabled, cancel = "Cancel", danger }: {
  visible?: boolean; title: string; children: React.ReactNode; confirm: string; onConfirm: () => void; onDismiss: () => void;
  confirmDisabled?: boolean; cancel?: string | null; danger?: boolean;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 24 }} onPress={onDismiss}>
        <Pressable onPress={() => {}} style={{ borderRadius: 26, padding: 20, backgroundColor: T.ink2, borderWidth: 1, borderColor: T.stroke, gap: 12 }}>
          <Text style={tx.h3}>{title}</Text>
          {children}
          <Row style={{ justifyContent: "flex-end", marginTop: 6 }}>
            {cancel ? <GhostButton sm onPress={onDismiss}>{cancel}</GhostButton> : null}
            {danger
              ? <Pressable disabled={confirmDisabled} onPress={onConfirm} style={{ height: 44, paddingHorizontal: 18, borderRadius: 14, backgroundColor: T.red, justifyContent: "center", opacity: confirmDisabled ? 0.5 : 1 }}><Text style={{ color: "#fff", fontWeight: "800" }}>{confirm}</Text></Pressable>
              : <GradButton sm disabled={confirmDisabled} onPress={onConfirm} style={{ minWidth: 110 }}>{confirm}</GradButton>}
          </Row>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => { setToastHandler((text) => setMsg({ text, id: Date.now() })); }, []);
  useEffect(() => {
    if (!msg) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true }).start();
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg, anim]);
  if (!msg) return null;
  return (
    <Animated.View pointerEvents="none" style={{
      position: "absolute", left: 20, right: 20, bottom: insets.bottom + 100, padding: 14, borderRadius: 16, backgroundColor: "#111c3d",
      borderWidth: 1, borderColor: T.stroke, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
    }}>
      <Text style={{ color: T.hi, fontWeight: "600", textAlign: "center" }}>{msg.text}</Text>
    </Animated.View>
  );
}

// ---------- photos ----------
export function Photo({ src, style }: { src: string; style?: StyleProp<ViewStyle> }) {
  return <Image source={{ uri: src }} style={[{ width: "100%", height: "100%" }, style as object]} contentFit="cover" transition={200} />;
}

export function EmojiArt({ emoji, color }: { emoji: string; color: string }) {
  return (
    <LinearGradient colors={[color, T.ink2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 54 }}>{emoji}</Text>
    </LinearGradient>
  );
}

export function ListingImage({ l, index = 0 }: { l: Listing; index?: number }) {
  const src = l.photos[index] ?? l.photos[0];
  if (src) return <Photo src={src} />;
  const c = R.category(l.categoryId);
  return <EmojiArt emoji={l.emoji ?? c.emoji} color={c.color} />;
}

/** Up to `max` photos; picked images are resized and uploaded straight away. */
export function PhotoPickerRow({ photos, max = 8, onChange }: { photos: string[]; max?: number; onChange: (p: string[]) => void }) {
  const [busy, setBusy] = useState(0);
  const add = async (camera: boolean) => {
    const picked = await pickImages({ max: max - photos.length, camera });
    if (!picked.length) return;
    setBusy(picked.length);
    const urls: string[] = [];
    for (const p of picked) {
      const u = await upload(p);
      if (u) urls.push(u);
      setBusy((b) => b - 1);
    }
    onChange([...photos, ...urls].slice(0, max));
  };
  const slot: ViewStyle = { width: 92, height: 92, borderRadius: 18, overflow: "hidden" };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {photos.length < max && (<>
        <Pressable onPress={() => add(false)} style={[slot, { borderWidth: 1.5, borderStyle: "dashed", borderColor: T.blueLight, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(29,78,216,0.12)" }]}>
          <Text style={{ fontSize: 26 }}>🖼️</Text><Text style={tx.tiny}>Gallery</Text>
        </Pressable>
        <Pressable onPress={() => add(true)} style={[slot, { borderWidth: 1.5, borderStyle: "dashed", borderColor: T.redLight, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(225,29,60,0.12)" }]}>
          <Text style={{ fontSize: 26 }}>📷</Text><Text style={tx.tiny}>Camera</Text>
        </Pressable>
      </>)}
      {Array.from({ length: busy }, (_, i) => <View key={"b" + i} style={[slot, { backgroundColor: T.glass, alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color="#fff" /></View>)}
      {photos.map((p, i) => (
        <View key={p} style={slot}>
          <Photo src={p} />
          {i === 0 && <View style={{ position: "absolute", left: 6, bottom: 6, backgroundColor: T.red, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>COVER</Text></View>}
          <Pressable onPress={() => onChange(photos.filter((x) => x !== p))} hitSlop={6} style={{ position: "absolute", right: 6, top: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>×</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

// ---------- listings ----------
export function HeartButton({ id, big }: { id: string; big?: boolean }) {
  useStore();
  const on = R.isFavorite(id);
  const size = big ? 42 : 32;
  return (
    <Pressable accessibilityLabel={on ? "Remove from saved" : "Save"} hitSlop={6}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); if (needAccount("to save items")) R.toggleFavorite(id); }}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: big ? 20 : 15, color: on ? T.red : "#fff" }}>{on ? "♥" : "♡"}</Text>
    </Pressable>
  );
}

const SCREEN_W = Dimensions.get("window").width;
export const CARD_W = (SCREEN_W - PAD * 2 - 12) / 2;

export function ListingCard({ l, width = CARD_W }: { l: Listing; width?: number }) {
  useStore();
  const mine = l.sellerId === R.myId;
  return (
    <Pressable onPress={() => router.push(`/listing/${l.id}`)} style={({ pressed }) => ({ width, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <View style={{ width, height: width * 1.05, borderRadius: 20, overflow: "hidden", backgroundColor: T.ink2 }}>
        <ListingImage l={l} />
        {!mine && <View style={{ position: "absolute", right: 8, top: 8 }}><HeartButton id={l.id} /></View>}
        {l.status === "Sold" && <View style={{ position: "absolute", left: 8, top: 8, backgroundColor: T.red, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}><Text style={{ color: "#fff", fontWeight: "900", fontSize: 11 }}>SOLD</Text></View>}
        {l.delivery && <View style={{ position: "absolute", left: 8, bottom: 8, backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: "#fff", fontSize: 11 }}>🚚 Delivery</Text></View>}
      </View>
      <Text style={{ color: T.mint, fontWeight: "800", fontSize: 16, marginTop: 8 }}>{R.money(l.price)}</Text>
      <Text style={{ color: T.hi, fontWeight: "600" }} numberOfLines={1}>{l.title}</Text>
      <Text style={tx.tiny} numberOfLines={1}>📍 {l.area} · {R.timeAgo(l.createdAt)}</Text>
    </Pressable>
  );
}

export function ListingGrid({ list }: { list: Listing[] }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: PAD, gap: 12, rowGap: 18 }}>
      {list.map((l) => <ListingCard key={l.id} l={l} />)}
    </View>
  );
}

export function ListingCarousel({ list }: { list: Listing[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 12 }}>
      {list.map((l) => <ListingCard key={l.id} l={l} width={160} />)}
    </ScrollView>
  );
}

// ---------- misc ----------
export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function SecurityQuestionPicker({ question, answer, onQuestion, onAnswer }: { question: string; answer: string; onQuestion: (q: string) => void; onAnswer: (a: string) => void }) {
  return (
    <>
      <FieldLabel>Security question (to reset a forgotten password)</FieldLabel>
      <ChipFlow>{R.securityQuestions.map((q) => <Chip key={q} label={q} on={question === q} onPress={() => onQuestion(q)} />)}</ChipFlow>
      {question ? <Field value={answer} onChange={(v) => onAnswer(v.slice(0, 100))} label="Your answer" placeholder="Only you should know this" /> : null}
    </>
  );
}

export const phoneFilter = (v: string) => v.replace(/[^\d+]/g, "").slice(0, 15);
export const SORTS = ["Newest", "Lowest price", "Highest price", "Most viewed"];
export const PRIVACY_URL = "https://rackit-liberia.vercel.app/privacy.html";
export const TERMS_URL = "https://rackit-liberia.vercel.app/terms.html";
export function chatTime(at: number) {
  const d = new Date(at), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
