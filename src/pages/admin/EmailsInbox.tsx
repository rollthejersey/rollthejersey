import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Inbox, RefreshCw, Reply, Archive, Mail, MailOpen, CheckCircle2, Send, Search, FileEdit } from "lucide-react";
import { Link } from "react-router-dom";

type EmailRow = {
  id: string;
  direction: "inbound" | "outbound";
  thread_id: string;
  from_email: string;
  from_name: string | null;
  to_email: string;
  subject: string | null;
  text_body: string | null;
  html_body: string | null;
  status: "unread" | "read" | "replied" | "archived";
  message_id: string | null;
  in_reply_to: string | null;
  created_at: string;
};

type ThreadSummary = {
  thread_id: string;
  subject: string;
  from_email: string;
  from_name: string | null;
  last_at: string;
  unread: number;
  total: number;
  status: EmailRow["status"];
};

const fmt = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
};

const EmailsInbox = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<EmailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread" | "archived">("all");
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    const { data, error } = await supabase
      .from("emails")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) {
      toast({ title: "Failed to load emails", description: error.message, variant: "destructive" });
    } else {
      setRows((data || []) as EmailRow[]);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    load();
    // realtime new mail
    const channel = supabase
      .channel("emails-inbox")
      .on("postgres_changes", { event: "*", schema: "public", table: "emails" }, () => load(true))
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const threads: ThreadSummary[] = useMemo(() => {
    const map = new Map<string, ThreadSummary>();
    for (const r of rows) {
      const key = r.thread_id;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          thread_id: key,
          subject: r.subject || "(no subject)",
          from_email: r.direction === "inbound" ? r.from_email : r.to_email,
          from_name: r.from_name,
          last_at: r.created_at,
          unread: r.status === "unread" && r.direction === "inbound" ? 1 : 0,
          total: 1,
          status: r.status,
        });
      } else {
        existing.total += 1;
        if (r.status === "unread" && r.direction === "inbound") existing.unread += 1;
        if (new Date(r.created_at) > new Date(existing.last_at)) {
          existing.last_at = r.created_at;
          existing.subject = r.subject || existing.subject;
          existing.status = r.status;
        }
      }
    }
    let list = Array.from(map.values()).sort((a, b) => +new Date(b.last_at) - +new Date(a.last_at));
    if (filter === "unread") list = list.filter((t) => t.unread > 0);
    if (filter === "archived") list = list.filter((t) => t.status === "archived");
    else list = list.filter((t) => t.status !== "archived");
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.from_email.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          (t.from_name || "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [rows, filter, search]);

  const activeRows = useMemo(
    () =>
      activeThread
        ? rows
            .filter((r) => r.thread_id === activeThread)
            .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
        : [],
    [rows, activeThread],
  );

  const activeMeta = useMemo(() => {
    if (!activeRows.length) return null;
    const firstInbound = activeRows.find((r) => r.direction === "inbound") || activeRows[0];
    const lastInbound = [...activeRows].reverse().find((r) => r.direction === "inbound");
    return {
      subject: activeRows[activeRows.length - 1].subject || "(no subject)",
      contactEmail: firstInbound.direction === "inbound" ? firstInbound.from_email : firstInbound.to_email,
      contactName: firstInbound.from_name,
      lastInboundMessageId: lastInbound?.message_id || null,
    };
  }, [activeRows]);

  const totals = useMemo(() => {
    const inboundUnread = rows.filter((r) => r.direction === "inbound" && r.status === "unread").length;
    return { unread: inboundUnread, total: new Set(rows.map((r) => r.thread_id)).size };
  }, [rows]);

  const openThread = async (threadId: string) => {
    setActiveThread(threadId);
    setReply("");
    // Mark unread inbound rows in this thread as read
    const unreadIds = rows
      .filter((r) => r.thread_id === threadId && r.direction === "inbound" && r.status === "unread")
      .map((r) => r.id);
    if (unreadIds.length) {
      await supabase.from("emails").update({ status: "read" }).in("id", unreadIds);
      setRows((prev) => prev.map((r) => (unreadIds.includes(r.id) ? { ...r, status: "read" } : r)));
    }
  };

  const archiveThread = async () => {
    if (!activeThread) return;
    const ids = rows.filter((r) => r.thread_id === activeThread).map((r) => r.id);
    await supabase.from("emails").update({ status: "archived" }).in("id", ids);
    setRows((prev) => prev.map((r) => (ids.includes(r.id) ? { ...r, status: "archived" } : r)));
    toast({ title: "Conversation archived" });
    setActiveThread(null);
  };

  const sendReply = async () => {
    if (!activeThread || !activeMeta || !reply.trim()) return;
    setSending(true);
    const subject = activeMeta.subject.startsWith("Re:") ? activeMeta.subject : `Re: ${activeMeta.subject}`;
    const { data, error } = await supabase.functions.invoke("send-email", {
      body: {
        template: "reply",
        to: activeMeta.contactEmail,
        subject,
        replyToMessageId: activeMeta.lastInboundMessageId,
        data: { message: reply },
      },
    });
    if (error || (data as any)?.error) {
      const msg = error?.message || (data as any)?.error?.message || "Failed to send reply";
      toast({ title: "Reply failed", description: typeof msg === "string" ? msg : "Check Resend", variant: "destructive" });
      setSending(false);
      return;
    }
    // Persist outbound row in same thread
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("emails").insert({
      direction: "outbound",
      thread_id: activeThread,
              from_email: "support@rollthejersey.com",
              from_name: "Roll The Jersey Support",
      to_email: activeMeta.contactEmail,
      subject,
      text_body: reply,
      html_body: null,
      status: "replied",
      message_id: (data as any)?.id || null,
      in_reply_to: activeMeta.lastInboundMessageId,
      replied_by: userData?.user?.id || null,
      replied_at: new Date().toISOString(),
    });
    // Mark thread inbound rows as replied
    const ids = rows.filter((r) => r.thread_id === activeThread && r.direction === "inbound").map((r) => r.id);
    if (ids.length) await supabase.from("emails").update({ status: "replied" }).in("id", ids);
    toast({ title: "Reply sent ✓" });
    setReply("");
    setSending(false);
    load(true);
  };

  const callbackUrl = `https://efubffrsnjeiqttqxlfd.supabase.co/functions/v1/inbound-email`;

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-1">
        <div>
          <h1 className="text-2xl">Inbox</h1>
          <p className="text-sm text-muted-foreground">
            Customer emails — {totals.unread} unread · {totals.total} conversations
          </p>
        </div>
        <Button onClick={() => load(true)} variant="outline" size="sm" disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mt-4 mb-2">
        <Link
          to="/rtj-admin/emails"
          className="px-4 py-2 text-sm border-b-2 border-foreground text-foreground inline-flex items-center gap-1.5"
        >
          <Inbox className="h-3.5 w-3.5" /> Messages
        </Link>
        <Link
          to="/rtj-admin/emails/contact-page"
          className="px-4 py-2 text-sm border-b-2 border-transparent text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
        >
          <FileEdit className="h-3.5 w-3.5" /> Contact Page
        </Link>
      </div>

      {/* Webhook callback URL banner */}
      <div className="border border-border bg-secondary/30 rounded-lg p-4 my-5">
        <div className="flex items-start gap-3">
          <Inbox className="h-4 w-4 mt-1 shrink-0" />
          <div className="min-w-0 flex-1">
             <div className="text-sm font-medium mb-1">Resend Inbound Webhook URL</div>
            <p className="text-xs text-muted-foreground mb-2">
              In Resend → Webhooks, create a webhook for the <code className="px-1 bg-muted rounded">email.inbound</code> event and paste this callback URL:
            </p>
            <div className="flex items-center gap-2">
              <code className="text-xs bg-background border border-border rounded px-2 py-1.5 flex-1 truncate">{callbackUrl}</code>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(callbackUrl);
                  toast({ title: "Copied to clipboard" });
                }}
              >
                Copy
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              You also need to set up an MX record on your domain in Resend → Domains so emails to your support address are routed here.
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[360px,1fr] gap-4 border border-border rounded-lg overflow-hidden">
        {/* Thread list */}
        <div className="border-r border-border flex flex-col min-h-[600px]">
          <div className="p-3 border-b border-border space-y-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search sender or subject…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-8"
              />
            </div>
            <div className="flex gap-1 text-xs">
              {(["all", "unread", "archived"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 rounded border transition-colors ${
                    filter === f ? "bg-foreground text-background border-foreground" : "border-border hover:border-foreground/40"
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-auto max-h-[700px]">
            {loading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading…</div>
            ) : threads.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                <Mail className="h-8 w-8 mx-auto mb-2 opacity-40" />
                No emails yet
              </div>
            ) : (
              threads.map((t) => {
                const isActive = activeThread === t.thread_id;
                const Icon = t.unread > 0 ? Mail : MailOpen;
                return (
                  <button
                    key={t.thread_id}
                    onClick={() => openThread(t.thread_id)}
                    className={`w-full text-left p-3 border-b border-border transition-colors ${
                      isActive ? "bg-secondary/50" : "hover:bg-secondary/30"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon className={`h-3.5 w-3.5 mt-1 shrink-0 ${t.unread > 0 ? "text-foreground" : "text-muted-foreground"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                           <div className={`text-sm truncate ${t.unread > 0 ? "font-medium" : "font-normal"}`}>
                            {t.from_name || t.from_email}
                          </div>
                          <div className="text-[11px] text-muted-foreground shrink-0">{fmt(t.last_at)}</div>
                        </div>
                        <div className={`text-xs truncate ${t.unread > 0 ? "text-foreground" : "text-muted-foreground"}`}>
                          {t.subject}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          {t.unread > 0 && <Badge variant="default" className="h-4 px-1.5 text-[10px]">{t.unread} new</Badge>}
                          {t.status === "replied" && <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">Replied</Badge>}
                          {t.total > 1 && <span className="text-[10px] text-muted-foreground">{t.total} messages</span>}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conversation pane */}
        <div className="flex flex-col min-h-[600px]">
          {!activeThread || !activeMeta ? (
            <div className="flex-1 flex flex-col items-center justify-center text-sm text-muted-foreground p-10">
              <Inbox className="h-10 w-10 mb-3 opacity-40" />
              Select a conversation to read and reply
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-border flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-semibold truncate">{activeMeta.subject}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    with <span className="text-foreground">{activeMeta.contactName || activeMeta.contactEmail}</span>
                    {activeMeta.contactName && <span className="ml-1">&lt;{activeMeta.contactEmail}&gt;</span>}
                  </div>
                </div>
                <Button onClick={archiveThread} variant="outline" size="sm">
                  <Archive className="h-3.5 w-3.5 mr-1.5" />
                  Archive
                </Button>
              </div>

              <div className="flex-1 overflow-auto p-4 space-y-3 bg-secondary/10">
                {activeRows.map((r) => {
                  const isInbound = r.direction === "inbound";
                  return (
                    <div
                      key={r.id}
                      className={`max-w-[88%] rounded-lg border p-3 ${
                        isInbound ? "bg-background border-border" : "bg-foreground text-background border-foreground ml-auto"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-2 text-[11px] opacity-80">
                        <span className="font-medium">
                          {isInbound ? r.from_name || r.from_email : "You"}
                        </span>
                        <span>{new Date(r.created_at).toLocaleString()}</span>
                      </div>
                      {r.html_body ? (
                        <iframe
                          title="email body"
                          srcDoc={r.html_body}
                          className="w-full bg-background rounded border-0 h-[260px]"
                          sandbox=""
                        />
                      ) : (
                        <div className="text-sm whitespace-pre-wrap leading-relaxed">{r.text_body || "(empty message)"}</div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-border p-3 bg-background">
                <Textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Reply to ${activeMeta.contactName || activeMeta.contactEmail}…`}
                  rows={4}
                  className="resize-none"
                />
                <div className="flex items-center justify-between mt-2">
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Sent from your store via Resend
                  </div>
                  <Button onClick={sendReply} disabled={sending || !reply.trim()} size="sm">
                    <Send className="h-3.5 w-3.5 mr-1.5" />
                    {sending ? "Sending…" : "Send reply"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default EmailsInbox;