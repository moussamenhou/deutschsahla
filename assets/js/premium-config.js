/* Public Supabase project settings. The publishable/anon key is meant for the
   browser and is safe only with the RLS policies in supabase/migrations. */
export const PREMIUM_CONFIG=Object.freeze({
  enabled:false,
  supabaseUrl:'https://YOUR_PROJECT.supabase.co',
  publishableKey:'YOUR_SUPABASE_PUBLISHABLE_KEY',
  bucket:'premium-content'
});
