"use client";
import { useState, type FormEvent } from "react";
import { api, useStore } from "@/lib/client";
import { naira } from "@/lib/catalogue";
import { useApi } from "@/lib/useApi";
import { ErrorBox, PageHead, Skeleton } from "@/components/app/ui";
import { Icon } from "@/components/Icon";

/** The server holds these rules too (referral.controller.js). */
const PER_FRIEND = 5000, MUST_SPEND = 100000, UNIT_POINTS = 200, UNIT_NAIRA = 1000;
const BANKS = [
  "Access Bank", "Citibank Nigeria", "Ecobank", "FairMoney", "FCMB", "Fidelity Bank", "First Bank", "Globus Bank", "GTBank", "Jaiz Bank", "Keystone Bank", "Kuda", "Lotus Bank",
  "Moniepoint", "OPay", "PalmPay", "Parallex Bank", "Polaris Bank", "PremiumTrust Bank", "Providus Bank", "Stanbic IBTC", "Standard Chartered", "Sterling Bank", "SunTrust Bank",
  "TAJBank", "UBA", "Union Bank", "Unity Bank", "Wema Bank", "Zenith Bank",
];
type Stats = { referrals: number; allTimeEarnedNaira: number; points: number; claimableNaira: number; pendingPayouts: { amountNaira: number }[] };
type Bank = { accountNumber: string; bankName: string; accountName: string } | null;

/** Invite friends, and withdraw what was earned. */
export default function ReferPage() {
  const { user } = useStore();
  const stats = useApi<Stats>("/referrals/stats?period=allTime", (b) => b.data);
  const bank = useApi<Bank>("/referrals/bank", (b) => b.data);
  const [copied, setCopied] = useState(false),
    [step, setStep] = useState<"" | "bank" | "confirm">(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const link = `https://excelacademyonline.com/invite/${user?.uid || ""}`;
  const words = "Join me on Excel Academy and prepare for your professional exams: ";
  const isNew = !!user?.metadata.creationTime && Date.now() - Date.parse(user.metadata.creationTime) < 30 * 864e5;

  const share = async () => {
    if (navigator.share) return void navigator.share({ title: "Join me on Excel Academy", text: words + link }).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(words + link)}`, "_blank", "noopener");
  };
  const withdraw = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/referrals/payout", { method: "POST" });
      setStep("");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
    stats.reload();
  };

  const s = stats.data, b = bank.data;
  const waiting = (s?.pendingPayouts || []).reduce((n, p) => n + (p.amountNaira || 0), 0);
  const failed = stats.error || bank.error;

  return (
    <>
      <PageHead title="Refer and earn" />
      <div className="rf">
        <section className="rf-hero">
          <h2>{naira(PER_FRIEND)} for every friend</h2>
          <p>Share your link. You earn when a friend joins with it and spends {naira(MUST_SPEND)} or more on courses in total.</p>
          <div className="rf-link">
            <span>{link}</span>
            <button type="button" onClick={() => navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); }, () => {})}>{copied ? "Copied" : "Copy"}</button>
          </div>
          <button type="button" className="pill-btn pill-btn--solid" onClick={share}>Share my link</button>
        </section>

        {failed ? (
          <ErrorBox message={failed} onRetry={() => { stats.reload(); bank.reload(); }} />
        ) : !s || (bank.loading && b === undefined) ? (
          <Skeleton h={260} />
        ) : (
          <section className="rf-card">
            <span className="rf-label">Ready to withdraw</span>
            <p className="rf-sum"><strong>{naira(s.claimableNaira)}</strong> <span>{s.points.toLocaleString()} points</span></p>
            {s.referrals > 0 && <p className="rf-note">{s.referrals === 1 ? "1 friend has" : `${s.referrals} friends have`} joined with your link. You have earned {naira(s.allTimeEarnedNaira)} in all.</p>}
            {waiting > 0 && <p className="rf-good">Request sent. We will pay {naira(waiting)} into your account.</p>}
            {b && step !== "bank" && (
              <div className="rf-bank">
                <span><strong>{b.accountName}</strong><small>{b.bankName}, {b.accountNumber}</small></span>
                <button type="button" onClick={() => setStep("bank")}>Change</button>
              </div>
            )}
            {step === "bank" && <BankForm bank={b || null} onClose={() => setStep("")} onSaved={() => { bank.reload(); setStep(!b && s.claimableNaira > 0 && !waiting ? "confirm" : ""); }} />}
            {step === "confirm" && b && (
              <div className="rf-ask">
                <p>Withdraw {naira(s.claimableNaira)} into {b.accountName}, {b.bankName} {b.accountNumber}?</p>
                <div>
                  <button type="button" className="pill-btn pill-btn--solid" disabled={busy} onClick={withdraw}>{busy ? "Sending…" : "Withdraw"}</button>
                  <button type="button" className="pill-btn" disabled={busy} onClick={() => setStep("")}>Not now</button>
                </div>
              </div>
            )}
            {error && <p className="rf-error" role="alert">{error}</p>}
            {s.claimableNaira > 0 && !waiting && !step && (
              <button type="button" className="pill-btn pill-btn--solid" onClick={() => setStep(b ? "confirm" : "bank")}>Withdraw</button>
            )}
            {!b && !step && !s.claimableNaira && <button type="button" className="pill-btn" onClick={() => setStep("bank")}>Add bank account</button>}
            <p className="rf-note">
              {s.claimableNaira > 0 || waiting > 0
                ? `${UNIT_POINTS} points = ${naira(UNIT_NAIRA)}. You need at least ${UNIT_POINTS} points to withdraw.`
                : "Nothing to withdraw yet. Share your link to start earning."}
            </p>
          </section>
        )}
        {isNew && <Invited />}
      </div>
    </>
  );
}

function BankForm({ bank, onClose, onSaved }: { bank: Bank; onClose: () => void; onSaved: () => void }) {
  const [number, setNumber] = useState(bank?.accountNumber || ""),
    [name, setName] = useState(bank?.bankName || ""),
    [holder, setHolder] = useState(bank?.accountName || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const digits = number.replace(/\s/g, "");
    if (!/^\d{10}$/.test(digits)) return setError("The account number must be 10 digits.");
    setBusy(true);
    setError("");
    try {
      await api("/referrals/bank", { method: "PUT", body: JSON.stringify({ accountNumber: digits, bankName: name.trim(), accountName: holder.trim() }) });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <form className="rf-form" onSubmit={save}>
      <h3>Where should we send your money?</h3>
      <label>Account number<input inputMode="numeric" maxLength={14} value={number} onChange={(e) => setNumber(e.target.value)} required placeholder="10 digits" /></label>
      <label>Bank<input list="rf-banks" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Type or choose your bank" /></label>
      <datalist id="rf-banks">{BANKS.map((x) => <option key={x} value={x} />)}</datalist>
      <label>Account name<input value={holder} onChange={(e) => setHolder(e.target.value)} required placeholder="Exactly as your bank has it" autoComplete="name" /></label>
      {error && <p className="rf-error" role="alert">{error}</p>}
      <div>
        <button className="pill-btn pill-btn--solid" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="pill-btn" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

/** New accounts can still say who invited them. */
function Invited() {
  const [link, setLink] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [ok, setOk] = useState(false);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await api("/referrals/claim", { method: "POST", body: JSON.stringify({ link: link.trim() }) });
      setOk(true);
    } catch (err) {
      setMsg((err as Error).message);
    }
    setBusy(false);
  };
  if (ok) return <section className="rf-card"><p className="rf-good"><Icon name="tick" size={16} /> Your friend&apos;s link is added. Thank you.</p></section>;
  return (
    <form className="rf-card rf-form" onSubmit={add}>
      <label>Did a friend invite you?<input type="url" value={link} onChange={(e) => setLink(e.target.value)} required placeholder="Paste their link" /></label>
      {msg && <p className="rf-error" role="alert">{msg}</p>}
      <div><button className="pill-btn" disabled={busy}>{busy ? "Adding…" : "Add"}</button></div>
    </form>
  );
}
