
import { createClient } from
  "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://krfizlpvhbvhttcbrucv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_bi1XAmt7qBcMihzC4hutZQ_-0heB3ch";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
