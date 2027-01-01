/**
 * Clearly labelled development-only UI fixtures.
 * Only used when VITE_USE_DEV_FIXTURES=true and VITE_API_BASE_URL is not set.
 * Never presented as real festival data.
 */
import { brandingConfig } from '../../config/branding'
import type { PublicAnnouncement } from './announcements/types'
import type { FestivalMeta } from './home/types'
import type {
  DepartmentLeaderboardRow,
  IndividualLeaderboardFilter,
  IndividualLeaderboardRow,
} from './leaderboards/types'
import type {
  PublicEventResultDetail,
  PublicResultSummary,
} from './results/types'
import type { ScheduleItem } from './schedule/types'
import type { PublicStudentProfile } from './students/types'

export const devMetaFixture: FestivalMeta = {
  editionId: brandingConfig.edition.id,
  editionName: brandingConfig.edition.name,
  editionYear: brandingConfig.edition.year,
  institutionName: brandingConfig.institution.name,
  dates: '14–16 Jan 2026 (Dev Preview)',
  tagline: brandingConfig.edition.tagline,
  description: brandingConfig.edition.description,
}

export const devResultsFixture: PublicResultSummary[] = [
  {
    eventId: 'evt-mappilapattu',
    eventName: 'Mappilapattu (Sample)',
    classification: 'individual',
    stageType: 'onstage',
    category: 'Music',
    status: 'published',
    publishedAt: '2026-01-14T11:30:00+05:30',
  },
  {
    eventId: 'evt-oppana',
    eventName: 'Oppana (Sample)',
    classification: 'group',
    stageType: 'onstage',
    category: 'Dance',
    status: 'published',
    publishedAt: '2026-01-14T15:15:00+05:30',
  },
  {
    eventId: 'evt-watercolour',
    eventName: 'Watercolour Painting (Sample)',
    classification: 'individual',
    stageType: 'offstage',
    category: 'Visual Arts',
    status: 'published',
    publishedAt: '2026-01-14T10:45:00+05:30',
  },
]

export const devResultDetailFixture: Record<string, PublicEventResultDetail> = {
  'evt-mappilapattu': {
    eventId: 'evt-mappilapattu',
    eventName: 'Mappilapattu (Sample)',
    classification: 'individual',
    stageType: 'onstage',
    category: 'Music',
    status: 'published',
    publishedAt: '2026-01-14T11:30:00+05:30',
    positions: [
      {
        position: 1,
        label: 'First Place',
        winners: [
          {
            entryId: 'ent-1',
            departmentName: 'English',
            points: 10,
            students: [
              {
                studentId: 'stu-101',
                name: 'Amina Rahman (Sample)',
                departmentName: 'English',
                year: 'III BA',
              },
            ],
          },
        ],
      },
      {
        position: 2,
        label: 'Second Place',
        winners: [
          {
            entryId: 'ent-2',
            departmentName: 'Commerce',
            points: 6,
            students: [
              {
                studentId: 'stu-102',
                name: 'Fathima Nisha (Sample)',
                departmentName: 'Commerce',
                year: 'II BCom',
              },
            ],
          },
        ],
      },
    ],
  },
  'evt-oppana': {
    eventId: 'evt-oppana',
    eventName: 'Oppana (Sample)',
    classification: 'group',
    stageType: 'onstage',
    category: 'Dance',
    status: 'published',
    publishedAt: '2026-01-14T15:15:00+05:30',
    positions: [
      {
        position: 1,
        label: 'First Place',
        winners: [
          {
            entryId: 'ent-3',
            departmentName: 'Computer Science',
            points: 20,
            students: [
              { studentId: 'stu-103', name: 'Hiba Mariyam (Sample)' },
              { studentId: 'stu-104', name: 'Rasha K (Sample)' },
            ],
          },
        ],
      },
    ],
  },
}

export const devDepartmentLeaderboardFixture: DepartmentLeaderboardRow[] = [
  {
    rank: 1,
    departmentId: 'dept-eng',
    departmentName: 'English (Sample)',
    earnedPoints: 84,
    penaltyPoints: 0,
    finalPoints: 84,
  },
  {
    rank: 2,
    departmentId: 'dept-cs',
    departmentName: 'Computer Science (Sample)',
    earnedPoints: 76,
    penaltyPoints: 2,
    finalPoints: 74,
  },
  {
    rank: 3,
    departmentId: 'dept-com',
    departmentName: 'Commerce (Sample)',
    earnedPoints: 68,
    penaltyPoints: 0,
    finalPoints: 68,
  },
]

export const devIndividualLeaderboardFixture: Record<
  IndividualLeaderboardFilter,
  IndividualLeaderboardRow[]
> = {
  overall: [
    {
      rank: 1,
      studentId: 'stu-101',
      studentName: 'Amina Rahman (Sample)',
      departmentName: 'English',
      year: 'III BA',
      points: 25,
    },
    {
      rank: 2,
      studentId: 'stu-102',
      studentName: 'Fathima Nisha (Sample)',
      departmentName: 'Commerce',
      year: 'II BCom',
      points: 19,
    },
  ],
  sargapradipa: [
    {
      rank: 1,
      studentId: 'stu-102',
      studentName: 'Fathima Nisha (Sample)',
      departmentName: 'Commerce',
      year: 'II BCom',
      points: 15,
    },
  ],
  kalapratibha: [],
  kalathilakam: [
    {
      rank: 1,
      studentId: 'stu-101',
      studentName: 'Amina Rahman (Sample)',
      departmentName: 'English',
      year: 'III BA',
      points: 20,
    },
  ],
}

export const devStudentProfileFixture: Record<string, PublicStudentProfile> = {
  'stu-101': {
    studentId: 'stu-101',
    name: 'Amina Rahman (Sample)',
    departmentName: 'English',
    year: 'III BA',
    totalPoints: 25,
    achievements: [
      {
        eventId: 'evt-mappilapattu',
        eventName: 'Mappilapattu (Sample)',
        classification: 'individual',
        stageType: 'onstage',
        category: 'Music',
        position: 1,
        pointsEarned: 10,
      },
    ],
  },
}

export const devScheduleFixture: ScheduleItem[] = [
  {
    scheduleId: 'sch-1',
    eventId: 'evt-mappilapattu',
    title: 'Mappilapattu (Sample)',
    date: '2026-01-14',
    startTime: '09:30',
    endTime: '11:00',
    venue: 'Main Auditorium',
    status: 'Completed',
    stageType: 'onstage',
  },
  {
    scheduleId: 'sch-2',
    eventId: 'evt-oppana',
    title: 'Oppana (Sample)',
    date: '2026-01-14',
    startTime: '14:00',
    endTime: '16:00',
    venue: 'Main Auditorium',
    status: 'Ongoing',
    stageType: 'onstage',
  },
  {
    scheduleId: 'sch-3',
    title: 'Classical Dance (Sample)',
    date: '2026-01-15',
    startTime: '10:00',
    endTime: '12:00',
    venue: 'Stage 2 · Seminar Hall',
    status: 'Upcoming',
    stageType: 'onstage',
  },
]

export const devAnnouncementsFixture: PublicAnnouncement[] = [
  {
    announcementId: 'ann-1',
    title: 'Welcome to Gulrang 2026 (Sample Announcement)',
    type: 'general',
    priority: 'high',
    publishedAt: '2026-01-14T08:30:00+05:30',
    summary:
      'Sample festival announcement demonstrating priority treatment and detail linking.',
    body: 'This is a sample development fixture announcement. Connect VITE_API_BASE_URL to load live announcements published by the MAMO College Fine Arts Committee.',
    relatedEventId: 'evt-oppana',
    relatedEventName: 'Oppana (Sample)',
  },
]
