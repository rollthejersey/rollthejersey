import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const hasShownWelcome = useRef(false);
  const { toast } = useToast();

  useEffect(() => {
    // Set up listener FIRST to catch auth events from OAuth redirects
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Use setTimeout to avoid potential deadlocks with Supabase internals
      setTimeout(() => {
        setSession(session);
        setLoading(false);
      }, 0);

      if (event === "SIGNED_IN" && session && !hasShownWelcome.current) {
        hasShownWelcome.current = true;
        // Only show welcome toast on a fresh sign-in within this browser session,
        // not on token refresh or page reloads with an existing session.
        const alreadyGreeted = sessionStorage.getItem("welcome_shown") === "1";
        if (!alreadyGreeted) {
          sessionStorage.setItem("welcome_shown", "1");
          const name = session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "";
          setTimeout(() => {
            toast({
              title: `Welcome back${name ? `, ${name}` : ""}!`,
              description: "Welcome back BROO.....",
            });
          }, 800);
        }
      }

      if (event === "SIGNED_OUT") {
        hasShownWelcome.current = false;
        sessionStorage.removeItem("welcome_shown");
      }
    });

    // Then restore session from storage
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [toast]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
