import AdminLayout from "@/components/layout/AdminLayout";
import { MessageCircle } from "lucide-react";

const AdminChatbot = () => (
  <AdminLayout>
    <h1 className="text-2xl mb-1">Chatbot</h1>
    <p className="text-sm text-muted-foreground mb-8">Configure your store chatbot</p>
    <div className="border border-border p-12 flex flex-col items-center gap-3 text-center">
      <MessageCircle className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">Chatbot configuration coming soon. Set up automated responses and customer support.</p>
    </div>
  </AdminLayout>
);

export default AdminChatbot;
