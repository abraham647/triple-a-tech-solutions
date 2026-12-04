import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Circle, Loader2, Package, Search, XCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getOrderStatusLabel, getOrderTimeline, OrderTrackingStatus } from "@/lib/orderTracking";

type TrackedOrder = {
  tracking_code: string;
  status: OrderTrackingStatus;
  amount: number;
  payment_method: string;
  product_name: string;
  quantity: number;
  created_at: string;
  mpesa_receipt: string | null;
};

const TrackOrder = () => {
  const [searchParams] = useSearchParams();
  const [orderCode, setOrderCode] = useState(searchParams.get("order") ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const code = searchParams.get("order");
    if (code) setOrderCode(code);
  }, [searchParams]);

  const searchOrder = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("order-status", {
        body: { tracking_code: orderCode.trim(), customer_phone: phone.trim() },
      });
      if (invokeError || data?.error || !data?.tracking_code) {
        throw new Error("We couldn't find an order matching those details. Check the reference and checkout phone.");
      }
      setOrder(data as TrackedOrder);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  const isFailed = order?.status === "failed" || order?.status === "cancelled";
  const currency = (amount: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(amount);

  return (
    <>
      <SEO title="Track Your Order | Triple A Tech Solutions" description="Check the latest status of your Triple A Tech Solutions order." path="/track-order" />
      <Navbar />
      <main className="min-h-screen pb-20 pt-24">
        <div className="container max-w-3xl px-4">
          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold uppercase text-primary">Order support</p>
            <h1 className="font-display text-3xl font-bold md:text-4xl">Track your order</h1>
            <p className="mt-3 max-w-xl text-muted-foreground">Enter the order reference and the phone number used at checkout to see its latest status.</p>
          </div>

          <form onSubmit={searchOrder} className="grid gap-4 border-y border-border py-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="tracking-code">Order reference</Label>
              <Input id="tracking-code" value={orderCode} onChange={event => setOrderCode(event.target.value)} placeholder="TRIPLEA-…" required maxLength={32} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tracking-phone">Checkout phone</Label>
              <Input id="tracking-phone" value={phone} onChange={event => setPhone(event.target.value)} placeholder="0712 345 678" required maxLength={30} />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking…</> : <><Search className="mr-2 h-4 w-4" /> Track order</>}
            </Button>
          </form>

          {error && <p role="alert" className="mt-5 text-sm text-destructive">{error}</p>}

          {order && (
            <section className="mt-8" aria-live="polite">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                <div>
                  <p className="text-sm text-muted-foreground">Order reference</p>
                  <p className="font-mono font-semibold">{order.tracking_code}</p>
                  <p className="mt-2 text-sm text-muted-foreground">Placed {new Date(order.created_at).toLocaleString()}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-display text-xl font-bold text-primary">{currency(Number(order.amount))}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{order.product_name || "Order"}{order.quantity > 1 ? ` · ${order.quantity} items` : ""}</p>
                  <p className="mt-1 text-sm font-medium">{getOrderStatusLabel(order.status)}</p>
                </div>
              </div>

              {isFailed ? (
                <div className="mt-6 flex items-start gap-3 border-b border-border py-5">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  <div>
                    <p className="font-semibold">{order.status === "failed" ? "Payment was not completed" : "Order cancelled"}</p>
                    <p className="mt-1 text-sm text-muted-foreground">Please contact our team if you need help with this order.</p>
                  </div>
                </div>
              ) : (
                <ol className="mt-7 space-y-0">
                  {getOrderTimeline(order.status, order.payment_method).map((step, index) => (
                    <li key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
                      {index < 4 && <span className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-px ${step.complete ? "bg-primary" : "bg-border"}`} />}
                      <span className="relative z-10 mt-0.5 bg-background">
                        {step.complete ? <CheckCircle2 className="h-6 w-6 text-primary" /> : <Circle className="h-6 w-6 text-muted-foreground" />}
                      </span>
                      <span className={step.current ? "font-semibold" : step.complete ? "text-foreground" : "text-muted-foreground"}>{step.label}</span>
                    </li>
                  ))}
                </ol>
              )}

              {order.mpesa_receipt && <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">M-Pesa receipt: <span className="font-mono text-foreground">{order.mpesa_receipt}</span></p>}
              {order.payment_method === "cash_on_delivery" && order.status !== "failed" && order.status !== "cancelled" && <p className="mt-4 text-sm text-muted-foreground">For pay-on-delivery orders, the remaining balance is due when your order arrives.</p>}
            </section>
          )}

          {!order && !error && !loading && <div className="mt-8 flex items-center gap-3 text-sm text-muted-foreground"><Package className="h-5 w-5" />Your private order progress will appear here.</div>}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default TrackOrder;