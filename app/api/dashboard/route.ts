
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type LeaderboardRow = {
  user_id: string
  name: string
  total_sec: number | string
  rank: number | string
}

const noCache = {
  'Cache-Control': 'no-store, max-age=0',
}

export async function GET(request: Request) {
  try {
    const supabase = await supabaseServer()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: noCache }
      )
    }

    const params = new URL(request.url).searchParams
    const parsedOffset = Number(params.get('tz') ?? 0)
    const offset = Number.isFinite(parsedOffset) ? parsedOffset : 0

    const [
      profileResult,
      leaderboardResult,
      sessionsResult,
    ] = await Promise.all([
      supabase
        .from('profiles')
        .select('name')
        .eq('id', user.id)
        .maybeSingle(),

      supabase.rpc('get_weekly_leaderboard'),

      // Use study_sessions for both session details and statistics.
      supabase
        .from('study_sessions')
        .select('id, started_at, ended_at, duration_sec')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false }),
    ])

    if (sessionsResult.error) {
      console.error(
        'Dashboard sessions query failed:',
        sessionsResult.error
      )

      return NextResponse.json(
        { error: 'Failed to load study sessions' },
        { status: 500, headers: noCache }
      )
    }

    if (leaderboardResult.error) {
      console.error(
        'Dashboard leaderboard RPC failed:',
        leaderboardResult.error
      )
    }

    const rows = sessionsResult.data ?? []

    // Convert timestamps into the user's local calendar date.
    const dayKey = (value: string | number) =>
      new Date(
        new Date(value).getTime() - offset * 60000
      )
        .toISOString()
        .slice(0, 10)

    const totalsByDay: Record<string, number> = {}

    for (const row of rows) {
      const key = dayKey(row.started_at)
      const duration = Number(row.duration_sec || 0)

      totalsByDay[key] =
        (totalsByDay[key] ?? 0) + duration
    }

    const now = Date.now()
    const today = dayKey(now)

    const week = Array.from({ length: 7 }, (_, index) => {
      const date = dayKey(
        now - (6 - index) * 86400000
      )

      return {
        date,
        sec: totalsByDay[date] ?? 0,
      }
    })

    let streak = 0
    let daysAgo = totalsByDay[today] ? 0 : 1

    while (
      totalsByDay[dayKey(now - daysAgo * 86400000)]
    ) {
      streak++
      daysAgo++
    }

    const todaySessions = rows.filter(
      (row) => dayKey(row.started_at) === today
    )

    const stats = {
      todaySec: totalsByDay[today] ?? 0,
      todaySessions,
      week,
      weekSec: week.reduce(
        (sum, item) => sum + item.sec,
        0
      ),
      streak,
      totalSec: rows.reduce(
        (sum, row) =>
          sum + Number(row.duration_sec || 0),
        0
      ),
      totalSessions: rows.length,
    }

    const leaderboardRows =
      (leaderboardResult.data ?? []) as LeaderboardRow[]

    const entries = leaderboardRows
      .filter((row) => Number(row.rank) <= 10)
      .map((row) => ({
        user_id: row.user_id,
        name: row.name,
        total_sec: Number(row.total_sec),
      }))

    const currentRow = leaderboardRows.find(
      (row) => row.user_id === user.id
    )

    const current = currentRow
      ? {
          user_id: currentRow.user_id,
          name: currentRow.name,
          rank: Number(currentRow.rank),
          total_sec: Number(currentRow.total_sec),
        }
      : null

    const leaderboard = {
      entries,
      current,
      available: !leaderboardResult.error,
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: profileResult.data?.name ?? 'there',
        },
        stats,
        top: entries,
        leaderboard,
        sessions: rows,
      },
      {
        status: 200,
        headers: noCache,
      }
    )
  } catch (error) {
    console.error('Dashboard API error:', error)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: noCache }
    )
  }
}
