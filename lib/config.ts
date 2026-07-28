export const hasSupabaseConfig = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export const demoModeEnabled = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const isSecureRuntime = hasSupabaseConfig && !demoModeEnabled;
