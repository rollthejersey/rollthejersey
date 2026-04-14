import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Bot } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const BotAdmin = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [chatId, setChatId] = useState("");
  const [label, setLabel] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const { data: chatIds = [], isLoading } = useQuery({
    queryKey: ["admin-telegram-chat-ids"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("telegram_chat_ids")
        .select("*")
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const addChatId = async () => {
    if (!chatId.trim()) return;
    const { error } = await (supabase as any)
      .from("telegram_chat_ids")
      .insert({ chat_id: chatId.trim(), label: label.trim() || null });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Chat ID added!" });
    setChatId("");
    setLabel("");
    qc.invalidateQueries({ queryKey: ["admin-telegram-chat-ids"] });
  };

  const toggleActive = async (item: any) => {
    await (supabase as any)
      .from("telegram_chat_ids")
      .update({ is_active: !item.is_active })
      .eq("id", item.id);
    qc.invalidateQueries({ queryKey: ["admin-telegram-chat-ids"] });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await (supabase as any)
      .from("telegram_chat_ids")
      .delete()
      .eq("id", deleteTarget.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Chat ID removed" });
    setDeleteTarget(null);
    qc.invalidateQueries({ queryKey: ["admin-telegram-chat-ids"] });
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl mb-1">Telegram Bot</h1>
        <p className="text-sm text-muted-foreground">
          Add Telegram chat IDs to receive order notifications. Each active chat ID will get a message when a new order is placed.
        </p>
      </div>

      <div className="border border-border p-4 mb-6 space-y-4">
        <h3 className="text-sm font-medium uppercase tracking-wide">Add New Chat ID</h3>
        <div className="flex gap-3 items-end">
          <div className="flex-1 space-y-1">
            <Label className="text-xs">Chat ID</Label>
            <Input
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="e.g. 123456789"
            />
          </div>
          <div className="flex-1 space-y-1">
            <Label className="text-xs">Label (optional)</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Owner, Manager"
            />
          </div>
          <Button onClick={addChatId} disabled={!chatId.trim()}>
            <Plus className="h-4 w-4 mr-2" />Add
          </Button>
        </div>
      </div>

      <div className="border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Chat ID</th>
              <th className="text-left p-3 font-medium text-xs uppercase tracking-wide">Label</th>
              <th className="text-center p-3 font-medium text-xs uppercase tracking-wide">Active</th>
              <th className="text-right p-3 font-medium text-xs uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {chatIds.length === 0 && !isLoading && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-muted-foreground">
                  <Bot className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  No chat IDs yet. Add one to start receiving order notifications.
                </td>
              </tr>
            )}
            {chatIds.map((item: any) => (
              <tr key={item.id} className="border-b border-border last:border-0">
                <td className="p-3 font-mono text-sm">{item.chat_id}</td>
                <td className="p-3 text-muted-foreground">{item.label || "—"}</td>
                <td className="p-3 text-center">
                  <Switch checked={item.is_active} onCheckedChange={() => toggleActive(item)} />
                </td>
                <td className="p-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this chat ID?</AlertDialogTitle>
            <AlertDialogDescription>
              This chat will stop receiving order notifications. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default BotAdmin;
