import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Download, FileText, Printer } from 'lucide-react'
import { Badge } from '../../components/data-display/Badge'
import { Card } from '../../components/data-display/Card'
import { SectionHeading } from '../../components/data-display/SectionHeading'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton'
import { env, isApiConfigured } from '../../config/env'
import { usePublicResults } from '../../features/public/results/hooks'
import { useSchedule } from '../../features/public/schedule/hooks'
import { formatDateTime } from '../../lib/utils'

function buildDownloadUrl(path: string): string {
  const base = env.VITE_API_BASE_URL.replace(/\/+$/, '')
  return `${base}${path}`
}

export function DownloadsPage() {
  const resultsQuery = usePublicResults()
  const scheduleQuery = useSchedule()

  const publishedResults = useMemo(
    () => (resultsQuery.data ?? []).filter((r) => r.status === 'published'),
    [resultsQuery.data],
  )

  const hasSchedule = (scheduleQuery.data ?? []).length > 0

  return (
    <div className="space-y-8">
      <SectionHeading
        as="h1"
        eyebrow="Public Documents"
        title="Official PDF Downloads"
        subtitle="Download published schedule and competition result documents without signing in."
      />

      {/* Core Downloads: Schedule + All Published Results */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-mask">
              <Calendar className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Schedule
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-ink">
              Complete Competition Schedule
            </h2>
            <p className="text-sm text-ink-soft">
              Chronological schedule of all published On-Stage and Off-Stage
              programs, dates, timings, and venues.
            </p>
          </div>
          {!hasSchedule && !scheduleQuery.isLoading ? (
            <Badge variant="neutral">Not yet published</Badge>
          ) : (
            <Link
              to="/schedule"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-ink/90"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Open Printable Schedule PDF
            </Link>
          )}
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-coral">
              <FileText className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Combined Results
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-ink">
              All Published Results
            </h2>
            <p className="text-sm text-ink-soft">
              Print or save every currently active published program result as a
              PDF, excluding drafts and withdrawn items.
            </p>
          </div>
          {publishedResults.length === 0 ? (
            <Badge variant="neutral">No published results yet</Badge>
          ) : (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-ink/90"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print / Save as PDF
            </button>
          )}
        </Card>
      </div>

      {/* Individual Program Result PDFs */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-ink">
          Individual Program Result PDFs
        </h2>

        {resultsQuery.isLoading ? (
          <LoadingSkeleton lines={5} label="Loading published program results" />
        ) : resultsQuery.isError ? (
          <ErrorState
            error={resultsQuery.error}
            onRetry={() => void resultsQuery.refetch()}
          />
        ) : publishedResults.length === 0 ? (
          <EmptyState
            title="No published program results"
            description="Individual program PDFs will appear here as soon as results are published."
            icon={<FileText className="h-5 w-5" />}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {publishedResults.map((item) => (
              <Card
                key={item.eventId}
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">
                      {item.stageType === 'onstage' ? 'On-Stage' : 'Off-Stage'}
                    </Badge>
                    <Badge variant="mask">
                      {item.classification === 'group' ? 'Group' : 'Individual'}
                    </Badge>
                  </div>
                  <h3 className="font-display text-base font-bold text-ink">
                    {item.eventName}
                  </h3>
                  {item.publishedAt ? (
                    <p className="text-xs text-ink-soft">
                      Published {formatDateTime(item.publishedAt)}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {isApiConfigured ? (
                    <a
                      href={buildDownloadUrl(
                        `/downloads/results/${encodeURIComponent(item.eventId)}.pdf`,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-cream transition hover:bg-ink/90"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download PDF
                    </a>
                  ) : (
                    <Link
                      to={`/results/${encodeURIComponent(item.eventId)}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-cream px-3 py-2 text-xs font-semibold text-ink transition hover:bg-line/50"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Open & Print PDF
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
