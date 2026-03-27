import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const AnnouncementBar = () => {
  const { data: notices = [] } = useQuery({
    queryKey: ["notices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notices")
        .select("id, text")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  if (notices.length === 0) return null;

  return (
    <div className="w-full bg-foreground text-background text-center text-xs py-2 tracking-wider uppercase font-normal">
      {notices[0].text}
    </div>
  );
};

export default AnnouncementBar;
