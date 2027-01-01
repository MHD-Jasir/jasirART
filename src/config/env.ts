import { z } from 'zod'

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().trim().optional().default('/api/v1'),
  VITE_SUPABASE_URL: z.string().trim().optional().default(''),
  VITE_SUPABASE_ANON_KEY: z.string().trim().optional().default(''),
  VITE_USE_DEV_FIXTURES: z
    .enum(['true', 'false', ''])
    .optional()
    .default('false')
    .transform(() => false),
})

const parsed = envSchema.safeParse(import.meta.env)

const rawEnv = parsed.success
  ? parsed.data
  : {
      VITE_API_BASE_URL: '/api/v1',
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
      VITE_USE_DEV_FIXTURES: false,
    }

export const env = {
  ...rawEnv,
  VITE_API_BASE_URL: rawEnv.VITE_API_BASE_URL || '/api/v1',
  VITE_USE_DEV_FIXTURES: false,
}

export const isApiConfigured = env.VITE_API_BASE_URL.length > 0
export const isSupabaseConfigured =
  env.VITE_SUPABASE_URL.length > 0 && env.VITE_SUPABASE_ANON_KEY.length > 0
