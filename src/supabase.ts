import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// These are PUBLIC browser credentials. Never put a service_role or secret key here.
export const supabase =
  url && publishableKey ? createClient(url, publishableKey) : null;
