import { useEffect } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { env } from '../config/env'
import { getSupabaseClient } from './supabase'

export interface PublicRealtimeOptions {
  /**
   * Public-safe Supabase Realtime channel name (e.g. "public:schedule", "public:announcements").
   */
  channelName: string
  eventName: string
  queryKey: QueryKey
  enabled?: boolean
}

const CHANNEL_TO_BACKEND_EVENTS: Record<string, string[]> = {
  'public:schedule': ['schedule.updated'],
  'public:announcements': ['announcement.updated'],
  'public:results': ['result.published', 'result.recalled'],
  'public:leaderboards': ['result.published', 'result.recalled', 'penalty.updated'],
  'public:templates': ['template.updated'],
}

/**
 * Subscribes to public-safe notifications (via backend SSE stream and optional Supabase Realtime)
 * and invalidates the authoritative query on notification, window focus, or reconnect.
 * Never trusts payload data as authoritative.
 */
export function usePublicRealtimeInvalidation({
  channelName,
  eventName,
  queryKey,
  enabled = true,
}: PublicRealtimeOptions): void {
  const queryClient = useQueryClient()
  const serializedKey = JSON.stringify(queryKey)

  useEffect(() => {
    if (!enabled) return

    const parsedKey = JSON.parse(serializedKey) as QueryKey
    const invalidate = () => {
      void queryClient.invalidateQueries({ queryKey: parsedKey })
    }

    const handleOnline = () => invalidate()
    window.addEventListener('online', handleOnline)

    // Connect to backend SSE stream /api/v1/realtime/stream
    let eventSource: EventSource | null = null
    if (typeof EventSource !== 'undefined') {
      const base = env.VITE_API_BASE_URL.replace(/\/+$/, '')
      const streamUrl = `${base}/realtime/stream`
      eventSource = new EventSource(streamUrl)
      const acceptedTypes = CHANNEL_TO_BACKEND_EVENTS[channelName] ?? [eventName]
      eventSource.addEventListener('update', (evt) => {
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as {
            type?: string
          }
          if (!payload.type || acceptedTypes.includes(payload.type)) {
            invalidate()
          }
        } catch {
          invalidate()
        }
      })
    }

    const supabase = getSupabaseClient()
    const channel = supabase
      ? supabase
          .channel(channelName)
          .on('broadcast', { event: eventName }, invalidate)
          .subscribe()
      : null

    return () => {
      window.removeEventListener('online', handleOnline)
      if (eventSource) {
        eventSource.close()
      }
      if (supabase && channel) {
        void supabase.removeChannel(channel)
      }
    }
  }, [channelName, eventName, enabled, queryClient, serializedKey])
}
