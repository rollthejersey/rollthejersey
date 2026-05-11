import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";
import { format } from "date-fns";
import { containsProfanity } from "@/lib/profanityFilter";
import { useNavigate } from "react-router-dom";

interface PublicReview {
  id: string;
  product_id: string;
  rating: number;
  title: string | null;
  body: string | null;
  reviewer_name: string | null;
  created_at: string;
}

interface Props {
  productId: string;
  productName: string;
}

const ProductReviews = ({ productId, productName }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const profanityCheck = useMemo(() => {
    const t = containsProfanity(title);
    if (t.flagged) return t;
    return containsProfanity(body);
  }, [title, body]);

  const tooShort = body.trim().length > 0 && body.trim().length < 5;
  const canSubmit =
    rating > 0 &&
    body.trim().length >= 5 &&
    !profanityCheck.flagged &&
    !submitting;

  const { data: reviews = [] } = useQuery({
    queryKey: ["public-reviews", productId],
    queryFn: async (): Promise<PublicReview[]> => {
      const { data, error } = await (supabase as any)
        .from("public_reviews")
        .select("*")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: whatsappUrl } = useQuery({
    queryKey: ["whatsapp-link"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("social_links")
        .select("url")
        .eq("platform", "whatsapp")
        .eq("is_active", true)
        .maybeSingle();
      return (data?.url as string) ?? null;
    },
    staleTime: 10 * 60 * 1000,
  });

  const handleAskQuestion = () => {
    const productUrl = typeof window !== "undefined" ? window.location.href : "";
    const text = `Hi! I have a question about: ${productName}\n${productUrl}`;
    let target = whatsappUrl || "";
    if (target) {
      try {
        const u = new URL(target);
        if (u.hostname.includes("wa.me") || u.hostname.includes("whatsapp")) {
          u.searchParams.set("text", text);
          target = u.toString();
        }
      } catch {
        // not a parseable URL — open as-is
      }
      window.open(target, "_blank", "noopener,noreferrer");
    } else {
      toast({
        title: "WhatsApp unavailable",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };

  const { count, average, distribution } = useMemo(() => {
    const c = reviews.length;
    const sum = reviews.reduce((a, r) => a + (r.rating || 0), 0);
    const avg = c > 0 ? sum / c : 0;
    const dist = [0, 0, 0, 0, 0];
    for (const r of reviews) {
      const idx = Math.min(5, Math.max(1, r.rating)) - 1;
      dist[idx]++;
    }
    return { count: c, average: avg, distribution: dist };
  }, [reviews]);

  const handleOpen = () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to write a review.",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (rating < 1) {
      toast({ title: "Pick a rating", description: "Please select 1–5 stars.", variant: "destructive" });
      return;
    }
    if (body.trim().length < 5) {
      toast({ title: "Review too short", description: "Please write at least 5 characters.", variant: "destructive" });
      return;
    }
    if (body.length > 2000 || title.length > 120) {
      toast({ title: "Too long", description: "Please shorten your review.", variant: "destructive" });
      return;
    }
    if (profanityCheck.flagged) {
      toast({
        title: "Offensive words detected",
        description: "Please be humble and rewrite your review without inappropriate language.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    const { error } = await (supabase as any).from("reviews").insert({
      user_id: user!.id,
      product_id: productId,
      rating,
      title: title.trim() || null,
      body: body.trim(),
      status: "approved",
      flagged: false,
      flag_reason: null,
    });
    setSubmitting(false);

    if (error) {
      toast({ title: "Could not submit", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Thanks for your review!", description: "Your review is now live." });
    setOpen(false);
    setRating(0);
    setTitle("");
    setBody("");
    qc.invalidateQueries({ queryKey: ["public-reviews", productId] });
  };

  return (
    <section className="border-t border-border mt-10 md:mt-16 pt-6 md:pt-12" aria-labelledby="reviews-heading">
      <div className="flex flex-row items-center justify-between gap-3 md:gap-4 mb-5 md:mb-10">
        <h2 id="reviews-heading" className="text-base md:text-2xl uppercase tracking-widest">
          Customer Reviews
        </h2>
        <div className="flex flex-col sm:flex-row gap-2 md:gap-3 shrink-0">
          <Button
            onClick={handleAskQuestion}
            variant="outline"
            arrow
            className="hidden md:inline-flex md:w-auto"
            size="lg"
          >
            Ask a question
          </Button>
          <Button onClick={handleOpen} arrow className="md:w-auto h-9 px-4 text-xs md:h-11 md:px-8 md:text-sm">
            Write a review
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[auto,1fr] gap-6 md:gap-16 items-center max-w-4xl md:border md:border-border p-0 md:p-12">
        {/* Average + stars */}
        <div className="text-left">
          <div className="text-4xl md:text-8xl font-normal mb-2 md:mb-3 leading-none">
            {count > 0 ? average.toFixed(1) : "0"}
          </div>
          <div className="flex justify-start gap-0.5 md:gap-1 mb-1 md:mb-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 md:h-7 md:w-7 ${
                  i < Math.round(average)
                    ? "fill-foreground text-foreground"
                    : "text-muted-foreground/30"
                }`}
              />
            ))}
          </div>
          <div className="text-xs md:text-sm text-muted-foreground tracking-wide">
            {count} review{count === 1 ? "" : "s"}
          </div>
        </div>

        {/* Distribution bars */}
        <div className="space-y-1.5 md:space-y-3 w-full">
          {[5, 4, 3, 2, 1].map((star) => {
            const c = distribution[star - 1];
            const pct = count > 0 ? (c / count) * 100 : 0;
            return (
              <div key={star} className="flex items-center gap-2 md:gap-4 text-xs md:text-sm">
                <span className="w-3 md:w-4 text-muted-foreground font-medium">{star}</span>
                <div className="flex-1 h-1.5 md:h-4 bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-foreground transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-6 md:w-8 text-right text-muted-foreground text-xs md:text-sm">{c}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review list */}
      {reviews.length > 0 && (
        <ul className="mt-12 space-y-8 max-w-3xl">
          {reviews.map((r) => (
            <li key={r.id} className="border-b border-border pb-8 last:border-0">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < r.rating ? "fill-foreground text-foreground" : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
                {r.title && <span className="text-sm font-medium">{r.title}</span>}
              </div>
              {r.body && (
                <p className="text-sm text-muted-foreground leading-relaxed mb-2 whitespace-pre-wrap">
                  {r.body}
                </p>
              )}
              <div className="text-xs text-muted-foreground tracking-wide">
                {r.reviewer_name || "Customer"} · {format(new Date(r.created_at), "PP")}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Write review dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-widest text-base">
              Review {productName}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wide">Rating</Label>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => {
                  const value = i + 1;
                  const filled = (hoverRating || rating) >= value;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRating(value)}
                      onMouseEnter={() => setHoverRating(value)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    >
                      <Star
                        className={`h-7 w-7 transition-colors ${
                          filled ? "fill-foreground text-foreground" : "text-muted-foreground/40"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="review-title" className="text-xs uppercase tracking-wide">
                Title (optional)
              </Label>
              <Input
                id="review-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Sum it up in a few words"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="review-body" className="text-xs uppercase tracking-wide">
                Your review
              </Label>
              <Textarea
                id="review-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="What did you love? What could be better?"
              />
              <div className="flex justify-between items-start gap-3">
                {profanityCheck.flagged ? (
                  <p className="text-xs text-destructive">
                    Offensive words detected — please be humble and rewrite kindly.
                  </p>
                ) : tooShort ? (
                  <p className="text-xs text-muted-foreground">Min. 5 characters.</p>
                ) : (
                  <span />
                )}
                <p className="text-xs text-muted-foreground text-right shrink-0">
                  {body.length}/2000
                </p>
              </div>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className={`w-full transition-opacity duration-300 ${
                profanityCheck.flagged ? "opacity-40" : ""
              }`}
              size="lg"
              arrow
            >
              {submitting
                ? "Submitting..."
                : profanityCheck.flagged
                ? "Offensive words detected"
                : "Submit review"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default ProductReviews;