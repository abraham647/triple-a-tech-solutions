import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Star, Loader2, MessageSquareText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const reviewSchema = z.object({
  order_code: z.string().trim().min(8, "Enter your order reference").max(32),
  customer_phone: z.string().trim().min(7, "Enter the phone used for the order").max(30),
  customer_name: z.string().trim().min(1, "Your name is required").max(120),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120),
  content: z.string().trim().min(5, "Please write a short review").max(2000),
});

interface Props {
  productId: string;
}

const ProductReviews = ({ productId }: Props) => {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ order_code: "", customer_phone: "", customer_name: "", rating: 5, title: "", content: "" });

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("product_reviews")
      .select("id, customer_name, rating, title, content, created_at")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(30);
    setReviews(data ?? []);
    setLoading(false);
  }, [productId]);

  useEffect(() => { void fetchReviews(); }, [fetchReviews]);

  const average = useMemo(() => reviews.length ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length : 0, [reviews]);

  const submit = async () => {
    const parsed = reviewSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach(issue => {
        if (issue.path[0]) nextErrors[String(issue.path[0])] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    setSending(true);
    setErrors({});
    try {
      const { error } = await supabase.functions.invoke("submit-product-review", {
        body: { ...parsed.data, product_id: productId },
      });
      if (error) throw error;
      toast({ title: "Review submitted", description: "We’ll publish it after a quick review." });
      setForm({ order_code: "", customer_phone: "", customer_name: "", rating: 5, title: "", content: "" });
      setFormOpen(false);
    } catch (error) {
      toast({ title: "Could not submit review", description: error instanceof Error ? error.message : "Check your order reference and phone number.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const setField = (field: keyof typeof form, value: string | number) => setForm(current => ({ ...current, [field]: value }));

  return (
    <section className="mt-16 border-t border-border pt-10" aria-labelledby="product-reviews-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="product-reviews-heading" className="font-display text-2xl font-bold">Customer reviews</h2>
          <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <div className="flex" aria-label={reviews.length ? `Average rating ${average.toFixed(1)} out of 5` : "No ratings yet"}>
              {[1, 2, 3, 4, 5].map(star => <Star key={star} className={`h-4 w-4 ${star <= Math.round(average) ? "fill-primary text-primary" : "text-muted-foreground"}`} />)}
            </div>
            <span>{reviews.length ? `${average.toFixed(1)} · ${reviews.length} review${reviews.length === 1 ? "" : "s"}` : "No reviews yet"}</span>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={() => setFormOpen(value => !value)}>
          <MessageSquareText className="mr-2 h-4 w-4" /> Write a review
        </Button>
      </div>

      {formOpen && (
        <div className="mt-6 max-w-2xl space-y-4 border-y border-border py-5">
          <p className="text-sm text-muted-foreground">Reviews are accepted from customers with a paid order. Use the same phone number used at checkout.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="review-order-code">Order reference</Label>
              <Input id="review-order-code" value={form.order_code} onChange={event => setField("order_code", event.target.value)} placeholder="TRIPLEA-…" />
              {errors.order_code && <p className="text-xs text-destructive">{errors.order_code}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="review-phone">Checkout phone</Label>
              <Input id="review-phone" value={form.customer_phone} onChange={event => setField("customer_phone", event.target.value)} placeholder="0712 345 678" />
              {errors.customer_phone && <p className="text-xs text-destructive">{errors.customer_phone}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="review-name">Your name</Label>
              <Input id="review-name" value={form.customer_name} onChange={event => setField("customer_name", event.target.value)} />
              {errors.customer_name && <p className="text-xs text-destructive">{errors.customer_name}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Your rating</Label>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map(value => (
                <Button key={value} type="button" variant="ghost" size="icon" aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-checked={form.rating === value} role="radio" onClick={() => setField("rating", value)}>
                  <Star className={`h-5 w-5 ${value <= form.rating ? "fill-primary text-primary" : "text-muted-foreground"}`} />
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="review-title">Review title (optional)</Label>
            <Input id="review-title" value={form.title} onChange={event => setField("title", event.target.value)} maxLength={120} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="review-content">Your review</Label>
            <Textarea id="review-content" rows={4} value={form.content} onChange={event => setField("content", event.target.value)} maxLength={2000} />
            {errors.content && <p className="text-xs text-destructive">{errors.content}</p>}
          </div>
          <Button type="button" onClick={submit} disabled={sending}>
            {sending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending…</> : "Submit review"}
          </Button>
        </div>
      )}

      <div className="mt-6 divide-y divide-border">
        {loading ? <p className="py-4 text-sm text-muted-foreground">Loading reviews…</p> : reviews.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Reviews from verified customers will appear here.</p>
        ) : reviews.map(review => (
          <article key={review.id} className="py-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <div className="flex" aria-label={`${review.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map(star => <Star key={star} className={`h-4 w-4 ${star <= review.rating ? "fill-primary text-primary" : "text-muted-foreground"}`} />)}
              </div>
              <span className="font-medium">{review.customer_name}</span>
              <time className="text-xs text-muted-foreground" dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString()}</time>
            </div>
            {review.title && <h3 className="mt-2 font-semibold">{review.title}</h3>}
            <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{review.content}</p>
          </article>
        ))}
      </div>
    </section>
  );
};

export default ProductReviews;