"use client";
import { useStore } from "@/lib/client";
import { naira } from "@/lib/catalogue";
import { useApi } from "@/lib/useApi";
import { Empty, ErrorBox, Skeleton } from "@/components/app/ui";

type Order = { reference: string; amount: number; paidAt?: string; channel?: string | null; courses?: { id: string; title: string; category?: string }[] };

/** A receipt that prints on its own page. */
export default function ReceiptPage({ params }: { params: { reference: string } }) {
  const { user } = useStore();
  const orders = useApi<Order[]>("/students/orders", (b) => b.data || []);
  const o = orders.data?.find((x) => x.reference === decodeURIComponent(params.reference));
  if (orders.error) return <ErrorBox message={orders.error} onRetry={orders.reload} />;
  if (!orders.data) return <Skeleton h={420} />;
  if (!o) return <Empty title="Receipt not found" action={<a className="pill-btn pill-btn--solid" href="/dashboard/account">Back to Account</a>} />;
  return (
    <div className="paper-page">
      <p className="no-print"><a href="/dashboard/account">Account</a></p>
      <article className="receipt">
        <header><img src="/img/logo.webp" alt="" width={56} height={41} /><div><h1>Payment receipt</h1><p>Excel Academy</p></div></header>
        <p className="receipt-sum">{naira(o.amount)}</p>
        <dl>
          <div><dt>Date</dt><dd>{o.paidAt ? new Date(o.paidAt).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }) : ""}</dd></div>
          <div><dt>Paid by</dt><dd>{user?.displayName || ""} {user?.email}</dd></div>
          <div><dt>Paid with</dt><dd>Paystack{o.channel ? `, ${o.channel.replace(/_/g, " ")}` : ""}</dd></div>
          <div><dt>Reference</dt><dd>{o.reference}</dd></div>
        </dl>
        <h2>Courses</h2>
        <ul>{(o.courses || []).map((c) => <li key={c.id}>{c.title}</li>)}</ul>
        <p className="rf-note">Thank you for learning with Excel Academy.</p>
      </article>
      <div className="sheet-do no-print"><button type="button" className="pill-btn pill-btn--solid" onClick={() => print()}>Print or save as PDF</button></div>
    </div>
  );
}
