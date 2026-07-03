import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ekftjuqazvloqizjznhx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_aw31zX0zx_uOcXQJK2A64w_ytyZwVYv';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);