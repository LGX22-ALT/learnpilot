"use client";

import { Github, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
      });
      if (authError) throw authError;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "暂时无法登录");
      setLoading(false);
    }
  }

  return (
    <div className="login-action">
      <button className="button button-primary button-large" type="button" onClick={signIn} disabled={loading}>
        {loading ? <LoaderCircle className="spin" size={19} /> : <Github size={19} />}
        使用 GitHub 继续
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
