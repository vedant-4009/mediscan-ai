import { createClient } from '@supabase/supabase-js';

// Deployment-friendly: prefer environment variables, fall back to the
// project defaults so local development works out of the box.
const SUPABASE_URL =
  process.env.REACT_APP_SUPABASE_URL || 'https://ekftjuqazvloqizjznhx.supabase.co';
const SUPABASE_KEY =
  process.env.REACT_APP_SUPABASE_ANON_KEY ||
  'sb_publishable_aw31zX0zx_uOcXQJK2A64w_ytyZwVYv';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
