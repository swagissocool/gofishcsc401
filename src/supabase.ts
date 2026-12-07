import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL || "https://hlnlndrzglxwiqiidwzu.supabase.co";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_YT5ohh7q_LQMrTBNk65wZQ_FR87pEO5";

// These are PUBLIC browser credentials. Never put a service_role or secret key here.
export const supabase =
  url && publishableKey ? createClient(url, publishableKey) : null;
