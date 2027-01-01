import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Medal,
  Printer,
  Users,
} from 'lucide-react'
import { Badge } from '../../components/data-display/Badge'
import { Card } from '../../components/data-display/Card'
import { PublicPosterGenerator } from '../../components/data-display/PublicPosterGenerator'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton'
import { usePublicResultDetail } from '../../features/public/results/hooks'
import { formatDateTime } from '../../lib/utils'

export function ResultDetailPage() {
  const { eventId = '' } = useParams()
  const query = usePublicResultDetail(eventId)
  const result = query.data

  return (
    <div className="space-y-6">
      <Link
        to="/results"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to results
      </Link>

      {query.isLoading ? (
        <LoadingSkeleton lines={6} label="Loading event result" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !result ? (
        <EmptyState
          title="Result not found"
          description="No published result was found for this event."
        />
      ) : (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{result.category}</Badge>
              <Badge variant="neutral">
                {result.stageType === 'onstage' ? 'Onstage' : 'Offstage'}
              </Badge>
              <Badge variant="mask">
                {result.classification === 'group' ? 'Group Entry' : 'Individual Entry'}
              </Badge>
              {result.status === 'recalled' ? (
                <Badge variant="amber" icon={<AlertCircle className="h-3.5 w-3.5" />}>
                  Temporarily Withdrawn
                </Badge>
              ) : (
                <Badge variant="pine">Published</Badge>
              )}
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                  {result.eventName}
                </h1>
                {result.publishedAt && result.status === 'published' ? (
                  <p className="mt-1 text-sm text-ink-soft">
                    Published {formatDateTime(result.publishedAt)}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                {result.status === 'published' ? (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-line/50"
                  >
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    Print / Save PDF
                  </button>
                ) : null}
                {result.status === 'published' && result.poster?.available ? (
                  <PublicPosterGenerator result={result} />
                ) : null}
              </div>
            </div>
          </Card>

          {result.status === 'recalled' ? (
            <Card className="border-amber/35 bg-amber/10">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Result Temporarily Withdrawn
                  </h2>
                  <p className="text-sm text-ink-soft">
                    {result.recalledMessage ??
                      'This result is temporarily withdrawn for verification.'}
                  </p>
                </div>
              </div>
            </Card>
          ) : result.notAwarded ? (
            <Card className="border-line bg-cream/70">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Not Awarded
                  </h2>
                  <p className="text-sm text-ink-soft">
                    This program result has been officially marked as Not Awarded.
                  </p>
                </div>
              </div>
            </Card>
          ) : result.positions.length === 0 ? (
            <EmptyState
              title="No winner entries listed"
              description="No winning positions have been published for this event."
            />
          ) : (
            <div className="space-y-4">
              {result.positions.map((posGroup) => (
                <Card key={posGroup.position} className="space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                    <div className="flex items-center gap-2">
                      <Medal
                        className="h-5 w-5 text-gold"
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-xl font-bold text-ink">
                        {posGroup.label}
                      </h2>
                    </div>
                    {posGroup.notAwarded ? (
                      <Badge variant="neutral">Not Awarded</Badge>
                    ) : null}
                  </div>

                  {posGroup.notAwarded ? (
                    <p className="text-sm font-medium text-ink-soft">
                      This position was officially marked as Not Awarded.
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                    {posGroup.winners.map((winner) => (
                      <div
                        key={winner.entryId}
                        className="rounded-xl border border-line bg-cream/60 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-soft uppercase">
                            {result.classification === 'group' ? (
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : null}
                            {winner.departmentName}
                          </span>
                          {winner.points !== undefined ? (
                            <Badge variant="gold">{winner.points} pts</Badge>
                          ) : null}
                        </div>

                        <ul className="mt-2.5 space-y-1.5">
                          {winner.students.map((student) => (
                            <li key={student.studentId}>
                              <Link
                                to={`/students/${encodeURIComponent(student.studentId)}`}
                                className="text-base font-semibold text-ink hover:text-coral hover:underline"
                              >
                                {student.name}
                              </Link>
                              {student.year ? (
                                <span className="ml-2 text-xs text-ink-soft">
                                  ({student.year})
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
