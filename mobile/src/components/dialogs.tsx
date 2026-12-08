import { useEffect, useState } from "react";
import { Text } from "react-native";
import { R } from "../lib/store";
import { Listing } from "../lib/seed";
import { Chip, ChipFlow, Dialog, Field, Row, tx } from "./ui";

export function OfferDialog({ visible, l, onDismiss, onSend }: { visible: boolean; l: Listing; onDismiss: () => void; onSend: (usd: number) => void }) {
  const start = () => String(R.fromUsd(Math.max(1, Math.floor(l.price * 0.9))));
  const [amount, setAmount] = useState(start);
  useEffect(() => { if (visible) setAmount(start()); }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = parseInt(amount || "0", 10);
  return (
    <Dialog visible={visible} title="Make an offer" confirm="Send offer" confirmDisabled={!(v > 0)} onDismiss={onDismiss} onConfirm={() => onSend(R.toUsd(v))}>
      <Text style={tx.body}>Asking price: {R.money(l.price)}</Text>
      <Field value={amount} onChange={(s) => setAmount(s.replace(/\D/g, "").slice(0, 8))} label="Your offer" keyboard="number-pad" prefix={R.moneySymbol()} />
      <Row gap={8}>
        {[0.95, 0.9, 0.8].map((f) => <Chip key={f} label={`${Math.round(f * 100)}%`} on={false} onPress={() => setAmount(String(R.fromUsd(Math.max(1, Math.floor(l.price * f)))))} />)}
      </Row>
    </Dialog>
  );
}

const REASONS = ["Scam or fraud", "Stolen item", "Illegal or banned item", "Offensive content", "Harassment", "Spam", "Other"];

export function ReportDialog({ visible, what, onDismiss, onSend }: { visible: boolean; what: string; onDismiss: () => void; onSend: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => { if (visible) { setReason(""); setNote(""); } }, [visible]);
  return (
    <Dialog visible={visible} title={`Report ${what}`} confirm="Send report" confirmDisabled={!reason} onDismiss={onDismiss}
      onConfirm={() => onSend(note.trim() ? `${reason}: ${note.trim()}` : reason)}>
      <Text style={tx.small}>Tell us what's wrong. Reports are private.</Text>
      <ChipFlow>{REASONS.map((r) => <Chip key={r} label={r} on={reason === r} onPress={() => setReason(r)} />)}</ChipFlow>
      <Field value={note} onChange={(v) => setNote(v.slice(0, 300))} label="More details (optional)" />
    </Dialog>
  );
}
