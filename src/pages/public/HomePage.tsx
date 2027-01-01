import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Calendar,
  Megaphone,
  Trophy,
} from 'lucide-react'
import { Badge } from '../../components/data-display/Badge'
import { BrandLogo } from '../../components/data-display/BrandLogo'
import { Card } from '../../components/data-display/Card'
import { SectionHeading } from '../../components/data-display/SectionHeading'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton'
import { brandingConfig } from '../../config/branding'
import { useAnnouncements } from '../../features/public/announcements/hooks'
import { useFestivalMeta } from '../../features/public/home/hooks'
import {
  useDepartmentLeaderboard,
  useIndividualLeaderboard,
} from '../../features/public/leaderboards/hooks'
import { usePublicResults } from '../../features/public/results/hooks'
import { useSchedule } from '../../features/public/schedule/hooks'
import { formatDateTime } from '../../lib/utils'

export function HomePage() {
  const metaQuery = useFestivalMeta()
  const announcementsQuery = useAnnouncements()
  const scheduleQuery = useSchedule()
  const deptLeaderboardQuery = useDepartmentLeaderboard()
  const individualLeaderboardQuery = useIndividualLeaderboard({ filter: 'overall' })
  const resultsQuery = usePublicResults()

  const meta = metaQuery.data
  const editionName = meta?.editionName ?? brandingConfig.edition.name
  const editionYear = meta?.editionYear ?? brandingConfig.edition.year
  const institutionName = meta?.institutionName ?? brandingConfig.institution.name
  const dates = meta?.dates ?? brandingConfig.edition.dates
  const description = meta?.description ?? brandingConfig.edition.description

  const latestAnnouncement = announcementsQuery.data?.[0]
  const scheduleHighlights = scheduleQuery.data?.slice(0, 4) ?? []
  const topDepartments = deptLeaderboardQuery.data?.slice(0, 5) ?? []
  const topIndividuals = individualLeaderboardQuery.data?.slice(0, 5) ?? []
  const recentResults = resultsQuery.data?.slice(0, 6) ?? []

  return (
    <div className="space-y-12">
      {/* Hero / Festival Identity */}
      <section className="festival-wash rounded-3xl border border-line p-6 shadow-xs sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="coral">{institutionName}</Badge>
              <Badge variant="gold">{dates}</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
              {editionName}{' '}
              <span className="text-coral">{editionYear}</span>
            </h1>
            <p className="text-base leading-relaxed text-ink-soft sm:text-lg">
              {description}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/results"
                className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-ink/90"
              >
                View Results
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/leaderboard"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                Leaderboards
              </Link>
              <Link
                to="/schedule"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                Schedule
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start rounded-2xl border border-line bg-paper/90 p-4 sm:p-5 lg:self-center">
            <BrandLogo
              src={brandingConfig.edition.logoPath}
              alt={brandingConfig.edition.logoAlt}
              fallbackLabel={editionName}
              className="h-20 sm:h-24"
            />
            <span className="h-14 w-px bg-line" aria-hidden="true" />
            <BrandLogo
              src={brandingConfig.institution.logoPath}
              alt={brandingConfig.institution.logoAlt}
              fallbackLabel={institutionName}
              className="h-16 sm:h-20"
            />
          </div>
        </div>
      </section>

      {/* Featured Announcement */}
      {latestAnnouncement ? (
        <section aria-label="Latest announcement">
          <Card className="border-coral/30 bg-paper">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      latestAnnouncement.priority === 'high' ? 'coral' : 'violet'
                    }
                    icon={<Megaphone className="h-3.5 w-3.5" />}
                  >
                    {latestAnnouncement.priority === 'high'
                      ? 'Priority Announcement'
                      : 'Latest Announcement'}
                  </Badge>
                  <span className="text-xs text-ink-soft">
                    {formatDateTime(latestAnnouncement.publishedAt)}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-ink">
                  {latestAnnouncement.title}
                </h2>
                <p className="text-sm text-ink-soft">
                  {latestAnnouncement.summary}
                </p>
              </div>
              <Link
                to={`/announcements/${encodeURIComponent(latestAnnouncement.announcementId)}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-line/50"
              >
                Read notice
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </section>
      ) : null}

      {/* Schedule Highlights */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Live Programme"
          title="Schedule Highlights"
          subtitle="Current and upcoming stage events as published by the festival desk."
          action={
            <Link
              to="/schedule"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral hover:underline"
            >
              Full schedule
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        {scheduleQuery.isLoading ? (
          <LoadingSkeleton lines={4} label="Loading schedule highlights" />
        ) : scheduleQuery.isError ? (
          <ErrorState
            error={scheduleQuery.error}
            onRetry={() => void scheduleQuery.refetch()}
          />
        ) : scheduleHighlights.length === 0 ? (
          <EmptyState
            title="No scheduled events published yet"
            description="Stage timings and venue updates will appear here once published."
            icon={<Calendar className="h-5 w-5" />}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {scheduleHighlights.map((item) => (
              <Card key={item.scheduleId} as="article" className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <Badge
                    variant={
                      item.status === 'Ongoing'
                        ? 'coral'
                        : item.status === 'Completed'
                          ? 'pine'
                          : item.status === 'Delayed'
                            ? 'amber'
                            : 'mask'
                    }
                  >
                    {item.status}
                  </Badge>
                  <h3 className="font-display text-base font-bold text-ink">
                    {item.title}
                  </h3>
                </div>
                <div className="space-y-1 text-xs text-ink-soft">
                  <p>
                    {item.date}
                    {item.startTime ? ` · ${item.startTime}` : ''}
                    {item.endTime ? `–${item.endTime}` : ''}
                  </p>
                  <p className="font-medium text-ink">{item.venue}</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Leaderboards Preview */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <SectionHeading
            eyebrow="Standings"
            title="Department Leaderboard"
            action={
              <Link
                to="/leaderboard/departments"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral hover:underline"
              >
                Full standings
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          {deptLeaderboardQuery.isLoading ? (
            <LoadingSkeleton lines={5} label="Loading department standings" />
          ) : deptLeaderboardQuery.isError ? (
            <ErrorState
              error={deptLeaderboardQuery.error}
              onRetry={() => void deptLeaderboardQuery.refetch()}
            />
          ) : topDepartments.length === 0 ? (
            <EmptyState
              title="No department standings yet"
              description="Department points will appear once results are published."
              icon={<Trophy className="h-5 w-5" />}
            />
          ) : (
            <Card className="overflow-hidden p-0">
              <ul className="divide-y divide-line">
                {topDepartments.map((dept) => (
                  <li
                    key={dept.departmentId}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink">
                        #{dept.rank}
                      </span>
                      <span className="truncate text-sm font-semibold text-ink">
                        {dept.departmentName}
                      </span>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-coral">
                      {dept.finalPoints} pts
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <SectionHeading
            eyebrow="Overall Champions"
            title="Individual Leaderboard"
            action={
              <Link
                to="/leaderboard/students"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral hover:underline"
              >
                All filters
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          {individualLeaderboardQuery.isLoading ? (
            <LoadingSkeleton lines={5} label="Loading individual standings" />
          ) : individualLeaderboardQuery.isError ? (
            <ErrorState
              error={individualLeaderboardQuery.error}
              onRetry={() => void individualLeaderboardQuery.refetch()}
            />
          ) : topIndividuals.length === 0 ? (
            <EmptyState
              title="No individual standings yet"
              description="Individual points will appear once results are published."
              icon={<Award className="h-5 w-5" />}
            />
          ) : (
            <Card className="overflow-hidden p-0">
              <ul className="divide-y divide-line">
                {topIndividuals.map((student) => (
                  <li
                    key={student.studentId}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink">
                        #{student.rank}
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={`/students/${encodeURIComponent(student.studentId)}`}
                          className="block truncate text-sm font-semibold text-ink hover:text-coral hover:underline"
                        >
                          {student.studentName}
                        </Link>
                        <p className="truncate text-xs text-ink-soft">
                          {student.departmentName} · {student.year}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-violet">
                      {student.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </section>

      {/* Recently Published Results */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Published"
          title="Recent Results"
          subtitle="Verified and published event results."
          action={
            <Link
              to="/results"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-coral hover:underline"
            >
              All results
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        {resultsQuery.isLoading ? (
          <LoadingSkeleton lines={4} label="Loading recent results" />
        ) : resultsQuery.isError ? (
          <ErrorState
            error={resultsQuery.error}
            onRetry={() => void resultsQuery.refetch()}
          />
        ) : recentResults.length === 0 ? (
          <EmptyState
            title="No results published yet"
            description="Published event results will appear here as soon as they are declared."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentResults.map((result) => (
              <Link
                key={result.eventId}
                to={`/results/${encodeURIComponent(result.eventId)}`}
                className="group block rounded-2xl border border-line bg-paper p-5 transition hover:border-coral/40 hover:shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="violet">{result.category}</Badge>
                  <Badge variant="neutral">
                    {result.stageType === 'onstage' ? 'Onstage' : 'Offstage'}
                  </Badge>
                  <Badge variant="mask">
                    {result.classification === 'group' ? 'Group' : 'Individual'}
                  </Badge>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-ink group-hover:text-coral">
                  {result.eventName}
                </h3>
                <p className="mt-2 text-xs text-ink-soft">
                  Published {formatDateTime(result.publishedAt)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
