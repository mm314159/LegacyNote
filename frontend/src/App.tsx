import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "write", type: "function", stateMutability: "nonpayable", inputs: [{ name: "recipient", type: "address" }, { name: "title", type: "string" }, { name: "message", type: "string" }, { name: "unlockAt", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "peek", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "address" }, { name: "", type: "address" }, { name: "", type: "string" }, { name: "", type: "uint256" }, { name: "", type: "bool" }, { name: "", type: "uint256" }] },
  { name: "open", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "string" }, { name: "", type: "string" }] },
  { name: "getMySent", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getMyReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalNotes", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#c084fc";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"inbox" | "write">("inbox");
  const [noteId, setNoteId] = useState("");
  const [to, setTo] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [unlockDays, setUnlockDays] = useState(30);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [openedNote, setOpenedNote] = useState<any>(null);

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalNotes" });
  const { data: sent, refetch: refetchSent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMySent", query: { enabled: !!address } });
  const { data: received, refetch: refetchReceived } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReceived", query: { enabled: !!address } });
  const { data: peekData } = useReadContract({ address: ADDR, abi: ABI, functionName: "peek", args: noteId ? [BigInt(noteId)] : undefined, query: { enabled: !!noteId } });
  const { data: openData, refetch: refetchOpen } = useReadContract({ address: ADDR, abi: ABI, functionName: "open", args: noteId ? [BigInt(noteId)] : undefined, query: { enabled: false } });

  useEffect(() => { if (isSuccess) { refetch(); refetchSent(); refetchReceived(); setTo(""); setTitle(""); setMessage(""); setTxHash(undefined); setTab("inbox"); } }, [isSuccess]);

  const peek = peekData as any;
  const now = Math.floor(Date.now() / 1000);
  const isUnlocked = peek ? now >= Number(peek[3]) : false;
  const sentIds = (sent as bigint[]) ?? [];
  const receivedIds = (received as bigint[]) ?? [];

  async function tryOpen() {
    const result = await refetchOpen();
    if (result.data) setOpenedNote(result.data);
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>📬 LegacyNote</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} notes sealed</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["inbox", "write"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "inbox" ? "My Notes" : "Write Note"}
            </button>
          ))}
        </div>

        {tab === "inbox" && (
          <div>
            <input value={noteId} onChange={e => { setNoteId(e.target.value); setOpenedNote(null); }} placeholder="Enter note ID to preview..." type="number" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            {peek && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 18, marginBottom: 12 }}>
                <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 15, marginBottom: 6 }}>{peek[2]}</div>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>From {shortAddr(peek[0])} → To {shortAddr(peek[1])}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 12, color: isUnlocked ? "#4ade80" : "#fbbf24" }}>
                    {isUnlocked ? "🔓 Unlocked" : `🔒 Unlocks ${formatDistanceToNow(Number(peek[3]))}`}
                  </span>
                  {isUnlocked && !openedNote && (
                    <button onClick={tryOpen} style={{ padding: "5px 12px", background: ACCENT, color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Open</button>
                  )}
                </div>
                {openedNote && (
                  <div style={{ marginTop: 12, background: "#0f172a", borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 14, color: "#e2e8f0", lineHeight: 1.6 }}>{openedNote[1]}</div>
                  </div>
                )}
              </div>
            )}
            {address && (
              <div style={{ display: "flex", gap: 12 }}>
                {sentIds.length > 0 && <div style={{ flex: 1, color: "#94a3b8", fontSize: 12 }}>Sent: {sentIds.map(id => <button key={id.toString()} onClick={() => setNoteId(id.toString())} style={{ margin: "0 2px", padding: "2px 6px", background: ACCENT + "22", color: ACCENT, border: "none", borderRadius: 4, cursor: "pointer", fontSize: 11 }}>#{id.toString()}</button>)}</div>}
                {receivedIds.length > 0 && <div style={{ flex: 1, color: "#94a3b8", fontSize: 12 }}>Received: {receivedIds.map(id => <button key={id.toString()} onClick={() => setNoteId(id.toString())} style={{ margin: "0 2px", padding: "2px 6px", background: "#22c55e22", color: "#4ade80", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 11 }}>#{id.toString()}</button>)}</div>}
              </div>
            )}
          </div>
        )}

        {tab === "write" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={to} onChange={e => setTo(e.target.value)} placeholder="Recipient address (0x...)" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Note title..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Your message to the future..." rows={4} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 12 }} />
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Unlock in: <span style={{ color: ACCENT }}>{unlockDays} days</span></div>
                  <input type="range" min={1} max={3650} value={unlockDays} onChange={e => setUnlockDays(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "write", args: [to as `0x${string}`, title, message, BigInt(Math.floor(Date.now() / 1000) + unlockDays * 86400)] }, { onSuccess: h => setTxHash(h) })} disabled={!to || !title || !message || isPending} style={{ width: "100%", padding: 12, background: to && title && message ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: to && title && message ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Sealing..." : isSuccess ? "✅ Note Sealed!" : "📬 Seal Note"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
