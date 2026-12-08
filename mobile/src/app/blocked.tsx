import { ScrollView, Text, View } from "react-native";
import { R, useStore } from "../lib/store";
import { Avatar, EmptyState, Glass, GhostButton, Row, Screen, TopBar, tx } from "../components/ui";

export default function Blocked() {
  useStore();
  const ids = R.state.blocked;
  return (
    <Screen>
      <TopBar title="Blocked users" />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
        {ids.length === 0 && <EmptyState emoji="🚫" title="No one blocked" subtitle="Blocked users' items and chats are hidden from you." />}
        {ids.map((id) => {
          const s = R.seller(id);
          return (
            <Glass key={id}><Row>
              <Avatar name={s?.name ?? "?"} size={44} photo={s?.photo} />
              <View style={{ flex: 1 }}><Text style={tx.md}>{s?.name ?? "RackIt user"}</Text><Text style={tx.tiny}>{s ? `${s.area}, ${s.county}` : ""}</Text></View>
              <GhostButton sm onPress={() => R.unblock(id)}>Unblock</GhostButton>
            </Row></Glass>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
