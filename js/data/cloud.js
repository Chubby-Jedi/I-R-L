// Where cloud saves live. Leave both empty and the game keeps everything on the device.
// Both values are public by design: Supabase > Project Settings > API Keys > "Publishable key" (or the older "anon public" key).
// Never put a secret key, a service_role key or a Google client secret here. See supabase/SETUP.md.
export const CLOUD = { url: '', key: '' };
