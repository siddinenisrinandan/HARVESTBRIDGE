import React, { useMemo, useState } from "react";
import { CheckCircle2, XCircle, Phone, Mail, Loader2, Trophy, Inbox, BadgeIndianRupee } from "lucide-react";
import { toast } from "sonner";
import { useAuth, type BuyerOffer } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { GoodsListing } from "@/types/dashboard";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

const timeAgo = (iso: string) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
};

/** Buyer requests on one listing, highest price first. The farmer accepts or rejects each one. */
export const useListingOffers = (listingId: string) => {
  const { offers } = useAuth();
  return useMemo(
    () =>
      offers
        .filter((o) => o.listingId === listingId)
        .sort((a, b) => b.pricePerQuintal - a.pricePerQuintal || new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()),
    [offers, listingId]
  );
};

export const ListingRequestsDialog: React.FC<{
  listing: GoodsListing | null;
  onOpenChange: (open: boolean) => void;
}> = ({ listing, onOpenChange }) => {
  const { decideOffer, updateListing, listings } = useAuth();
  const requests = useListingOffers(listing?.id ?? "");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmSold, setConfirmSold] = useState(false);
  const [selling, setSelling] = useState(false);
  // use the live copy so the status updates while the window is open
  const live = listings.find((l) => l.id === listing?.id) ?? listing;
  const isSold = live?.status === "sold";
  const hasAccepted = requests.some((o) => o.status === "accepted");

  const markSold = async () => {
    if (!live) return;
    setSelling(true);
    try {
      await updateListing(live.id, { status: "sold" });
      toast.success(`${live.cropName} marked as sold`);
      setConfirmSold(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setSelling(false);
    }
  };

  const decide = async (o: BuyerOffer, decision: "accepted" | "rejected") => {
    setBusyId(o.id);
    try {
      await decideOffer(o.id, decision);
      toast.success(decision === "accepted" ? `Offer from ${o.buyerName || "the buyer"} accepted` : "Offer rejected");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const best = requests[0];

  return (
    <Dialog
      open={!!listing}
      onOpenChange={(o) => {
        if (!o) setConfirmSold(false);
        onOpenChange(o);
      }}
    >
      <DialogContent className="w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto [&>*]:min-w-0 max-w-lg rounded-3xl p-5 sm:p-6">
        {listing && (
          <>
            <DialogHeader>
              <DialogTitle>Buyer requests · {listing.cropName}</DialogTitle>
              <DialogDescription>
                You asked {inr(listing.expectedPricePerQuintal)}/quintal for {listing.totalTonnes} t. Highest price is shown first.
              </DialogDescription>
            </DialogHeader>

            {requests.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Inbox className="w-10 h-10 mx-auto text-zinc-300" />
                <p className="font-bold text-zinc-700 dark:text-zinc-200">No requests yet</p>
                <p className="text-sm text-zinc-500">Buyers' offers will appear here.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {requests.map((o) => {
                  const diff = ((o.pricePerQuintal - listing.expectedPricePerQuintal) / listing.expectedPricePerQuintal) * 100;
                  const isBest = o.id === best?.id && requests.length > 1;
                  const accepted = o.status === "accepted";
                  const rejected = o.status === "rejected";
                  return (
                    <li
                      key={o.id}
                      className={`rounded-2xl border p-3.5 space-y-3 ${
                        accepted
                          ? "border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30"
                          : rejected
                            ? "border-zinc-200 dark:border-zinc-800 opacity-60"
                            : "border-zinc-200 dark:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-extrabold text-zinc-900 dark:text-zinc-50 truncate flex items-center gap-1.5">
                            {o.buyerName || "Buyer"}
                            {isBest && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                                <Trophy className="w-3 h-3" /> Best price
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {o.tonnes} t · {timeAgo(o.sentAt)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-black text-[#1E5E3A] dark:text-emerald-400">{inr(o.pricePerQuintal)}/Q</p>
                          <p className={`text-[11px] font-bold ${diff >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                            {diff >= 0 ? "+" : ""}
                            {diff.toFixed(1)}% vs your price
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-500">
                        Total: <span className="font-bold text-zinc-800 dark:text-zinc-200">{inr(o.tonnes * 10 * o.pricePerQuintal)}</span>
                      </p>

                      {o.status === "awaiting_farmer" && isSold ? (
                        <p className="text-xs font-bold text-zinc-400">Lot sold: no answer needed</p>
                      ) : o.status === "awaiting_farmer" ? (
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => decide(o, "accepted")}
                            className="h-11 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold gap-1.5"
                          >
                            {busyId === o.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                            Accept
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={busyId === o.id}
                            onClick={() => decide(o, "rejected")}
                            className="h-11 rounded-xl font-bold gap-1.5"
                          >
                            <XCircle className="w-4 h-4" /> Reject
                          </Button>
                        </div>
                      ) : accepted ? (
                        <div className="space-y-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-black">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accepted
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {o.buyerPhone && (
                              <a
                                href={`tel:${o.buyerPhone.replace(/\s/g, "")}`}
                                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-300 text-sm font-bold text-[#1E5E3A] dark:text-emerald-300"
                              >
                                <Phone className="w-4 h-4" /> Call {o.buyerPhone}
                              </a>
                            )}
                            {o.buyerEmail && (
                              <a
                                href={`mailto:${o.buyerEmail}`}
                                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-700 dark:text-zinc-200"
                              >
                                <Mail className="w-4 h-4" /> Email
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5" /> Rejected
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* finish the deal */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
              {isSold ? (
                <p className="flex items-center justify-center gap-2 h-12 rounded-2xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-sm font-black">
                  <BadgeIndianRupee className="w-5 h-5" /> Sold. Buyers no longer see this lot.
                </p>
              ) : confirmSold ? (
                <div className="space-y-2">
                  <p className="text-sm text-zinc-600 dark:text-zinc-300">
                    Mark <b>{live?.cropName}</b> as sold? It will be removed from the buyers' list.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" variant="outline" onClick={() => setConfirmSold(false)} disabled={selling} className="h-11 rounded-xl font-bold">
                      Cancel
                    </Button>
                    <Button type="button" onClick={markSold} disabled={selling} className="h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold">
                      {selling ? <Loader2 className="w-4 h-4 animate-spin" /> : "Yes, sold"}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant={hasAccepted ? "default" : "outline"}
                  onClick={() => setConfirmSold(true)}
                  className={`w-full h-12 rounded-2xl font-bold gap-2 ${hasAccepted ? "bg-zinc-900 hover:bg-zinc-800 text-white" : ""}`}
                >
                  <BadgeIndianRupee className="w-5 h-5" /> Mark as sold
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
