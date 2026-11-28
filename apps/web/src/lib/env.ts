function requireEnv(name: string): string {
  const value = import.meta.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}. ` +
      `Copy .env.example to .env.development and fill in the values.`
    );
  }
  return value;
}

export const env = {
  SUPABASE_URL: requireEnv('VITE_SUPABASE_URL'),
  SUPABASE_KEY: requireEnv('VITE_SUPABASE_PUBLISHABLE_KEY'),
} as const;
