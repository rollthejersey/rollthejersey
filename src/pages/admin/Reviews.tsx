import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { Star, Eye, Check, X, Pencil, Trash2, Flag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AdminReviews = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [viewing, setViewing] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [editBody, setEditBody] = useState("");
  const [modNote, setModNote] = useState("");
  const [filter, setFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data: reviews = [] } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("reviews")
        .select("*, product:products(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = (() => {
    let list = reviews;
    if (filter === "flagged") {
      list = reviews.filter((r: any) => r.flagged);
    } else if (filter === "clean") {
      list = reviews.filter((r: any) => !r.flagged);
    } else if (filter !== "all") {
      list = reviews.filter((r: any) => r.status === filter);
    }
    // Always surface flagged/profanity reviews first for fast moderation
    return [...list].sort((a: any, b: any) => {
      if (!!b.flagged !== !!a.flagged) return b.flagged ? 1 : -1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  })();

  const flaggedCount = reviews.filter((r: any) => r.flagged).length;

  const updateReview = async (id: string, updates: any) => {
    const { error } = await (supabase as any).from("reviews").update(updates).eq("id", id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Review updated" });
    qc.invalidateQueries({ queryKey: ["admin-reviews"] });
  };

  const confirmDeleteReview = async () => {
    if (!deleteTarget) return;
    await (supabase as any).from("reviews").delete().eq("id", deleteTarget);
    toast({ title: "Review deleted" });
    qc.invalidateQueries({ queryKey: ["admin-reviews"] });
    setDeleteTarget(null);
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    updateReview(editing.id, { body: editBody, moderator_note: modNote });
    setEditing(null);
  };

  const statusColor = (s: string) => {
    if (s === "approved") return "bg-green-100 text-green-800";
    if (s === "rejected") return "bg-red-100 text-red-800";
    return "bg-yellow-100 text-yellow-800";
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl mb-1">Reviews</h1>
          <p className="text-sm text-muted-foreground font-normal">Manage and moderate product reviews</p>
        </div>
        <div className="flex items-center gap-3">
          {flaggedCount > 0 && (
            <button
              onClick={() => setFilter("flagged")}
              className="flex items-center gap-2 px-3 py-2 text-xs uppercase tracking-widest border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors"
            >
              <Flag className="h-3.5 w-3.5" />
              {flaggedCount} Flagged
            </button>
          )}
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Reviews</SelectItem>
              <SelectItem value="flagged">⚠ Flagged / Profanity</SelectItem>
              <SelectItem value="clean">Clean Only</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Product</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Rating</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Review</th>
              <th className="text-left p-3 font-medium font-sans text-sm uppercase tracking-wide">Status</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Date</th>
              <th className="text-right p-3 font-medium font-sans text-sm uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r: any) => (
              <tr key={r.id} className={`border-b border-border last:border-0 ${r.flagged ? "bg-destructive/5" : ""}`}>
                <td className="p-3">{r.product?.name ?? "Unknown"}</td>
                <td className="p-3">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3 w-3 ${i < r.rating ? "fill-foreground text-foreground" : "text-muted-foreground/30"}`} />
                    ))}
                  </div>
                </td>
                <td className="p-3 max-w-[200px] truncate">
                  {r.flagged && <Flag className="h-3 w-3 text-destructive inline mr-1" />}
                  {r.body?.slice(0, 60) ?? "—"}
                </td>
                <td className="p-3">
                  <span className={`text-xs px-2 py-0.5 rounded ${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td className="p-3 text-right text-muted-foreground">{format(new Date(r.created_at), "PP")}</td>
                <td className="p-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setViewing(r)} aria-label="View review"><Eye className="h-4 w-4" /></button>
                    <button onClick={() => updateReview(r.id, { status: "approved", flagged: false })} aria-label="Approve"><Check className="h-4 w-4 text-green-600" /></button>
                    <button onClick={() => updateReview(r.id, { status: "rejected" })} aria-label="Reject"><X className="h-4 w-4 text-red-600" /></button>
                    <button onClick={() => { setEditing(r); setEditBody(r.body ?? ""); setModNote(r.moderator_note ?? ""); }} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setDeleteTarget(r.id)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">
                <Star className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                No reviews found
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* View Dialog */}
      <Dialog open={!!viewing} onOpenChange={(v) => !v && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Review Details</DialogTitle></DialogHeader>
          {viewing && (
            <div className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Product</span>
                <span>{viewing.product?.name ?? "Unknown"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rating</span>
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < viewing.rating ? "fill-foreground text-foreground" : "text-muted-foreground/30"}`} />
                  ))}
                </div>
              </div>
              {viewing.title && <div><span className="text-muted-foreground">Title:</span> {viewing.title}</div>}
              <div><span className="text-muted-foreground">Review:</span><p className="mt-1">{viewing.body}</p></div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className={`text-xs px-2 py-0.5 rounded ${statusColor(viewing.status)}`}>{viewing.status}</span>
              </div>
              {viewing.flagged && (
                <div className="p-3 border border-destructive/30 bg-destructive/5">
                  <p className="text-xs font-medium text-destructive mb-1">⚠ Auto-flagged</p>
                  <p className="text-xs text-muted-foreground">{viewing.flag_reason}</p>
                </div>
              )}
              {viewing.moderator_note && (
                <div><span className="text-muted-foreground">Moderator Note:</span><p className="mt-1 text-xs">{viewing.moderator_note}</p></div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span>{format(new Date(viewing.created_at), "PPp")}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Review</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Review Text</Label><Textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} rows={4} /></div>
            <div className="space-y-2"><Label>Moderator Note</Label><Textarea value={modNote} onChange={(e) => setModNote(e.target.value)} rows={2} placeholder="Internal note..." /></div>
            <Button onClick={handleSaveEdit} className="w-full">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the review. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteReview} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Yes, Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminReviews;
