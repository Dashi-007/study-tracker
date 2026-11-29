'use client'
import AnimatedContent from './AnimatedContent'
import { HeatCalendar } from '@/components/charts/heat-calendar'
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CalendarRange,
  Clock3,
  Flame,
  Search,
  TimerReset,
  TrendingUp,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react'

import Header from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  RadialBarChart,
  RadialBar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { hm } from '@/lib/format'
import { useStudyData } from '@/lib/useStudyData'
import type { StudySession } from '@/lib/study-types'

type RangeKey = '7d' | '30d' | '90d' | 'all'
type Point = { label: string; value: number; detail: string }

const ranges: { value: RangeKey; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' },
]

const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const dayStart = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }

const dateLabel = (d: Date, options: Intl.DateTimeFormatOptions = {}) =>
  d.toLocaleDateString(undefined, options)

const duration = (s: StudySession) => Math.max(0, Number(s.duration_sec) || 0)

// ── Tooltip shared style ──────────────────────────────────────
function ChartTooltip({ active, payload, label, formatter }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold text-foreground">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-muted-foreground">
          {formatter ? formatter(p.value) : p.value}
        </p>
      ))}
    </div>
  )
}

// ── Metric card ───────────────────────────────────────────────
function Metric({ title, value, description, icon: Icon, change }: {
  title: string; value: string; description: string; icon: LucideIcon; change?: number
}) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div>
          <CardDescription className="text-[11px] font-bold uppercase tracking-[.12em]">
            {title}
          </CardDescription>
          <CardTitle className="mt-2 text-[1.8rem] font-semibold tracking-[-.055em]">
            {value}
          </CardTitle>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
          <Icon size={18} />
        </span>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-2 pt-1">
        <p className="text-xs text-muted-foreground">{description}</p>
        {change !== undefined && (
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${change >= 0 ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}>
            {change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(Math.round(change))}%
          </span>
        )}
      </CardContent>
    </Card>
  )
}

// ── Focus activity — AreaChart ────────────────────────────────
function ActivityChart({ points }: { points: Point[] }) {
  const data = points.map((p) => ({ name: p.label, value: Math.round(p.value / 60), detail: p.detail }))
  return (
    <ResponsiveContainer width="100%" height={225}>
      <AreaChart data={data} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}m`} />
        <Tooltip content={<ChartTooltip formatter={(v: number) => `${v} min`} />} />
        <Area type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2} fill="url(#areaGrad)" dot={false} activeDot={{ r: 4, fill: 'var(--primary)' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// ── Today's goal — RadialBarChart ─────────────────────────────
function GoalRadial({ percent }: { percent: number }) {
  const clamped = Math.min(100, Math.round(percent))
  const data = [{ value: clamped }]
  return (
    <ResponsiveContainer width="100%" height={160}>
      <RadialBarChart
        cx="50%" cy="50%"
        innerRadius="68%" outerRadius="90%"
        startAngle={90} endAngle={-270}
        data={data}
        barSize={12}
      >
        <RadialBar
          dataKey="value"
          cornerRadius={6}
          background={{ fill: 'var(--muted)' }}
          fill="var(--primary)"
        />
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-2xl font-semibold" style={{ fontSize: 28, fontWeight: 700, fill: 'var(--foreground)' }}>
          {clamped}%
        </text>
      </RadialBarChart>
    </ResponsiveContainer>
  )
}

// ── When you study — RadarChart ───────────────────────────────
function HourRadar({ items }: { items: { label: string; value: number }[] }) {
  const data = items.map((item) => ({ subject: item.label.split(' · ')[0], value: Math.round(item.value / 60) }))
  return (
    <ResponsiveContainer width="100%" height={220}>
      <RadarChart data={data}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} />
        <Radar dataKey="value" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.2} strokeWidth={2} dot={{ r: 3, fill: 'var(--primary)' }} />
        <Tooltip content={<ChartTooltip formatter={(v: number) => `${v} min`} />} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

// ── Best study days — horizontal BarChart ─────────────────────
function WeekdayBars({ items }: { items: { label: string; value: number }[] }) {
  const data = items.map((item) => ({ name: item.label, value: Math.round(item.value / 60) }))
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
        <XAxis type="number" hide domain={[0, max]} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} width={30} />
        <Tooltip content={<ChartTooltip formatter={(v: number) => `${v} min`} />} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={16}>
          {data.map((_, i) => (
            <Cell key={i} fill={`color-mix(in srgb, var(--primary) ${40 + Math.round((data[i].value / max) * 60)}%, var(--secondary))`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Leaderboard inline bars ───────────────────────────────────
function LeaderboardBars({ entries, userId, myRank }: { entries: any[]; userId: string; myRank: any }) {
  const top = entries.slice(0, 5)
  const max = Math.max(...top.map((e) => e.total_sec), 1)
  return (
    <div className="space-y-2">
      {top.map((entry, i) => {
        const isMe = entry.user_id === userId
        const pct = Math.round((entry.total_sec / max) * 100)
        return (
          <div key={entry.user_id} className={`space-y-1 rounded-lg px-2 py-2 ${isMe ? 'bg-secondary' : ''}`}>
            <div className="flex items-center gap-2 text-xs">
              <span className="w-4 text-center text-muted-foreground">{i + 1}</span>
              <span className={`min-w-0 flex-1 truncate ${isMe ? 'font-semibold text-primary' : 'font-medium'}`}>
                {entry.name}{isMe ? ' · you' : ''}
              </span>
              <strong className="tabular-nums">{hm(entry.total_sec)}</strong>
            </div>
            <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${pct}%`, opacity: isMe ? 1 : 0.5 }}
              />
            </div>
          </div>
        )
      })}
      {myRank && (
        <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
          Your rank
          <strong className="float-right text-foreground">
            {myRank.rank ? `#${myRank.rank}` : 'Not ranked'}
          </strong>
        </div>
      )}
    </div>
  )
}

export default function DashboardAnalytics() {
  const { user, leaderboard, sessions = [], loading, reload } = useStudyData()

  const [range, setRange] = useState<RangeKey>('30d')
  const [view, setView] = useState<'overview' | 'sessions'>('overview')
  const [search, setSearch] = useState('')
  const [goalMinutes, setGoalMinutes] = useState(60)
  const [goalLoaded, setGoalLoaded] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('st_daily_goal_minutes')
      if (saved) setGoalMinutes(Math.min(360, Math.max(15, Number(saved) || 60)))
    } catch { }
    setGoalLoaded(true)
  }, [])

  useEffect(() => {
    if (!goalLoaded) return
    try { localStorage.setItem('st_daily_goal_minutes', String(goalMinutes)) } catch { }
  }, [goalMinutes, goalLoaded])

  const allSessions = useMemo(() =>
    sessions
      .map((s) => ({ ...s, duration_sec: duration(s) }))
      .filter((s) => s.duration_sec > 0 && Number.isFinite(new Date(s.started_at).getTime())),
    [sessions]
  )

  const today = new Date()
  const todayStart = dayStart(today)
  const days = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : null
  const start = days ? new Date(todayStart.getTime() - (days - 1) * 86400000) : null

  const selected = useMemo(() =>
    allSessions.filter((s) => !start || new Date(s.started_at).getTime() >= start.getTime()),
    [allSessions, start?.getTime()]
  )

  const previous = useMemo(() => {
    if (!start || !days) return []
    const before = new Date(start.getTime() - days * 86400000)
    return allSessions.filter((s) => { const t = new Date(s.started_at).getTime(); return t >= before.getTime() && t < start.getTime() })
  }, [allSessions, start?.getTime(), days])

  const total = selected.reduce((sum, s) => sum + duration(s), 0)
  const previousTotal = previous.reduce((sum, s) => sum + duration(s), 0)
  const count = selected.length
  const avg = count ? total / count : 0
  const activeDays = new Set(selected.map((s) => dateKey(new Date(s.started_at)))).size
  const dailyAvg = activeDays ? total / activeDays : 0
  const change = previousTotal ? ((total - previousTotal) / previousTotal) * 100 : total > 0 ? 100 : 0

  const todayKey = dateKey(today)
  const todaySessions = allSessions.filter((s) => dateKey(new Date(s.started_at)) === todayKey)
  const todayTotal = todaySessions.reduce((sum, s) => sum + duration(s), 0)
  const goalSec = goalMinutes * 60
  const goalPercent = goalSec ? (todayTotal / goalSec) * 100 : 0

  const streak = useMemo(() => {
    const active = new Set(allSessions.map((s) => dateKey(new Date(s.started_at))))
    const cursor = dayStart(new Date())
    if (!active.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1)
    let n = 0
    while (active.has(dateKey(cursor))) { n++; cursor.setDate(cursor.getDate() - 1) }
    return n
  }, [allSessions])

  const chartPoints = useMemo<Point[]>(() => {
    if (range === 'all') {
      return Array.from({ length: 12 }, (_, i) => {
        const d = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const value = allSessions.reduce((sum, s) => {
          const x = new Date(s.started_at)
          const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`
          return sum + (k === key ? duration(s) : 0)
        }, 0)
        return { label: dateLabel(d, { month: 'short' }), value, detail: dateLabel(d, { month: 'long', year: 'numeric' }) }
      })
    }
    if (range === '90d') {
      return Array.from({ length: 13 }, (_, i) => {
        const end = new Date(todayStart.getTime() - (12 - i) * 7 * 86400000)
        const from = new Date(end.getTime() - 6 * 86400000)
        const value = allSessions.reduce((sum, s) => {
          const t = new Date(s.started_at).getTime()
          return sum + (t >= from.getTime() && t < end.getTime() + 86400000 ? duration(s) : 0)
        }, 0)
        return { label: dateLabel(from, { day: 'numeric', month: 'short' }), value, detail: `Week of ${dateLabel(from, { day: 'numeric', month: 'short' })}` }
      })
    }
    const n = range === '7d' ? 7 : 30
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(todayStart.getTime() - (n - 1 - i) * 86400000)
      const key = dateKey(d)
      const value = allSessions.reduce((sum, s) => sum + (dateKey(new Date(s.started_at)) === key ? duration(s) : 0), 0)
      return {
        label: range === '7d' ? dateLabel(d, { weekday: 'short' }) : dateLabel(d, { day: 'numeric' }),
        value,
        detail: dateLabel(d, { weekday: 'long', day: 'numeric', month: 'long' }),
      }
    })
  }, [allSessions, range, todayStart.getTime()])

  const weekdayData = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const totals = Array(7).fill(0) as number[]
    selected.forEach((s) => { const d = new Date(s.started_at).getDay(); totals[(d + 6) % 7] += duration(s) })
    return labels.map((label, i) => ({ label, value: totals[i] }))
  }, [selected])

  const hourData = useMemo(() => {
    const blocks = [
      { label: 'Late night · 12–4', start: 0, end: 4, value: 0 },
      { label: 'Early morning · 4–8', start: 4, end: 8, value: 0 },
      { label: 'Morning · 8–12', start: 8, end: 12, value: 0 },
      { label: 'Afternoon · 12–4', start: 12, end: 16, value: 0 },
      { label: 'Evening · 4–8', start: 16, end: 20, value: 0 },
      { label: 'Night · 8–12', start: 20, end: 24, value: 0 },
    ]
    selected.forEach((s) => {
      const h = new Date(s.started_at).getHours()
      const block = blocks.find((x) => h >= x.start && h < x.end)
      if (block) block.value += duration(s)
    })
    return blocks
  }, [selected])

  const heatWeeks = 16
  const heatCalendar = useMemo(() => {
    const byDayMinutes = new Map<string, number>()
    allSessions.forEach((s) => {
      const key = dateKey(new Date(s.started_at))
      byDayMinutes.set(key, (byDayMinutes.get(key) ?? 0) + duration(s) / 60)
    })
    const now = new Date()
    const endUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    const mondayOffset = (endUtc.getUTCDay() + 6) % 7
    const lastMonday = new Date(endUtc.getTime() - mondayOffset * 86400000)
    const startMonday = new Date(lastMonday.getTime() - (heatWeeks - 1) * 7 * 86400000)
    let peakMinutes = 60
    for (const mins of byDayMinutes.values()) if (mins > peakMinutes) peakMinutes = Math.ceil(mins)
    const values = Array.from({ length: heatWeeks }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const cellDate = new Date(startMonday.getTime() + (w * 7 + d) * 86400000)
        const key = `${cellDate.getUTCFullYear()}-${String(cellDate.getUTCMonth() + 1).padStart(2, '0')}-${String(cellDate.getUTCDate()).padStart(2, '0')}`
        const mins = byDayMinutes.get(key) ?? 0
        return Math.min(1, mins / peakMinutes)
      })
    )
    return { values, maxCount: peakMinutes, endDate: endUtc }
  }, [allSessions])

  const bestDay = useMemo(() => {
    const totals = new Map<string, number>()
    selected.forEach((s) => { const key = dateKey(new Date(s.started_at)); totals.set(key, (totals.get(key) ?? 0) + duration(s)) })
    return [...totals.entries()].sort((a, b) => b[1] - a[1])[0]
  }, [selected])

  const longest = allSessions.reduce<StudySession | null>((best, s) => !best || duration(s) > duration(best) ? s : best, null)

  const sessionRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...selected]
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
      .filter((s) => !q || dateLabel(new Date(s.started_at), { dateStyle: 'full' }).toLowerCase().includes(q))
      .slice(0, 25)
  }, [selected, search])

  if (!user && loading) {
    return <main className="min-h-screen bg-background"><div className="p-12 text-center text-muted-foreground" role="status">Loading your analytics…</div></main>
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-background">
        <Card className="mx-auto mt-16 max-w-lg">
          <CardHeader>
            <CardTitle>Analytics unavailable</CardTitle>
            <CardDescription>We couldn't load your study data. Try refreshing.</CardDescription>
          </CardHeader>
          <CardContent><Button onClick={() => void reload()}>Try again</Button></CardContent>
        </Card>
      </main>
    )
  }

  const leaderboardEntries = leaderboard?.entries ?? []
  const myRank = leaderboard?.current
  const displayName = leaderboardEntries.find((e) => e.user_id === user.id)?.name || user.name

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

        <Header name={displayName} streak={streak} page="dash" />

        <section className="mb-7 mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-.06em] sm:text-4xl">
              Study analytics<span className="text-primary">.</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Understand your consistency, focus patterns, and progress over time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void reload()} disabled={loading}>
              <Activity size={15} />{loading ? 'Refreshing…' : 'Refresh'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.location.assign('/')}>
              <Zap size={15} />Start focus session
            </Button>
          </div>
        </section>
        <AnimatedContent
          distance={100}
          direction="vertical"
          duration={0.8}
          ease="power3.out"
          blur={0}
          stagger={0.08}
          threshold={0.1}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(['overview', 'sessions'] as const).map((tab) => (
                <Button key={tab} size="sm" variant={view === tab ? 'secondary' : 'outline'} onClick={() => setView(tab)}>
                  {tab === 'overview' ? 'Overview' : 'Session history'}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {ranges.map((r) => (
                <Button key={r.value} size="sm" variant={range === r.value ? 'secondary' : 'outline'} onClick={() => setRange(r.value)}>
                  {r.label}
                </Button>
              ))}
            </div>
          </div>

          {view === 'overview' ? (
            <>
              {/* Metrics row */}
              <section className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Metric title="Focus time" value={hm(total)} description={range === 'all' ? 'All recorded sessions' : `Last ${range === '7d' ? '7 days' : range === '30d' ? '30 days' : '90 days'}`} icon={Clock3} change={range === 'all' ? undefined : change} />
                <Metric title="Sessions" value={count.toLocaleString()} description={`${activeDays} active ${activeDays === 1 ? 'day' : 'days'} in this period`} icon={TimerReset} />
                <Metric title="Average session" value={hm(avg)} description="Per completed session" icon={Activity} />
                <Metric title="Daily average" value={hm(dailyAvg)} description="On days you studied" icon={TrendingUp} />
              </section>

              {/* Focus activity (AreaChart) + Today's goal (RadialBar) */}
              <section className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,.85fr)]">
                <Card className="border-border shadow-sm">
                  <CardHeader className="flex flex-row items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base tracking-tight">Focus activity</CardTitle>
                      <CardDescription className="mt-1">Study time across your selected period</CardDescription>
                    </div>
                    <span className="rounded-lg bg-secondary p-2 text-primary"><BarChart3 size={17} /></span>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-1 flex items-baseline gap-2">
                      <strong className="text-2xl tracking-[-.05em]">{hm(total)}</strong>
                      <span className="text-xs text-muted-foreground">total focus</span>
                    </div>
                    <ActivityChart points={chartPoints} />
                    <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{range === 'all' ? 'Monthly · last 12 months' : range === '90d' ? 'Weekly · last 90 days' : `Daily · last ${range === '7d' ? 'week' : 'month'}`}</span>
                      <span>{count} sessions</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base tracking-tight">Today's goal</CardTitle>
                    <CardDescription>Set a daily target and build a consistent routine</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <GoalRadial percent={goalPercent} />
                    <div className="mt-1 text-center">
                      <p className="text-sm font-semibold">{hm(todayTotal)} <span className="text-xs font-normal text-muted-foreground">of {hm(goalSec)}</span></p>
                      <p className="mt-1 text-xs font-semibold text-primary">
                        {goalPercent >= 100 ? 'Goal completed today!' : `${hm(Math.max(0, goalSec - todayTotal))} left`}
                      </p>
                    </div>
                    <div className="mt-4 border-t border-border pt-4">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <label htmlFor="goal-minutes" className="font-semibold">Daily goal</label>
                        <span className="text-muted-foreground">{goalMinutes} min</span>
                      </div>
                      <input id="goal-minutes" type="range" min={15} max={360} step={15} value={goalMinutes} onChange={(e) => setGoalMinutes(Number(e.target.value))} className="w-full accent-primary" />
                      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>15 min</span><span>6 hours</span></div>
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* Consistency map + When you study (Radar) */}
              <section className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
                <Card className="border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base tracking-tight">Consistency map</CardTitle>
                    <CardDescription>Your last 12 weeks of study activity</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto pb-1">
                      <HeatCalendar unit="min" weeks={heatWeeks} maxCount={heatCalendar.maxCount} values={heatCalendar.values} endDate={heatCalendar.endDate} color="var(--primary)" className="mx-auto" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base tracking-tight">When you study</CardTitle>
                    <CardDescription>Focus time by time of day</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <HourRadar items={hourData} />
                  </CardContent>
                </Card>
              </section>

              {/* Best study days (horizontal Bar) + Personal records + Leaderboard */}
              <section className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
                <Card className="border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base tracking-tight">Best study days</CardTitle>
                    <CardDescription>Focus time by weekday</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <WeekdayBars items={weekdayData} />
                  </CardContent>
                </Card>

                <Card className="border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base tracking-tight">Personal records</CardTitle>
                    <CardDescription>Your strongest study moments</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { icon: Trophy, label: 'Longest session', value: longest ? hm(duration(longest)) : '—', sub: null, bg: 'bg-secondary', fg: 'text-primary' },
                      { icon: CalendarDays, label: 'Best day in period', value: bestDay ? hm(bestDay[1]) : '—', sub: bestDay ? dateLabel(new Date(bestDay[0]), { dateStyle: 'medium' }) : 'No sessions yet', bg: 'bg-amber-500/10', fg: 'text-amber-600 dark:text-amber-400' },
                      { icon: Flame, label: 'Current streak', value: `${streak} days`, sub: null, bg: 'bg-green-500/10', fg: 'text-green-600 dark:text-green-400' },
                    ].map(({ icon: Icon, label, value, sub, bg, fg }) => (
                      <div key={label} className="flex items-center gap-3 rounded-xl bg-muted p-3">
                        <span className={`grid size-9 place-items-center rounded-lg ${bg} ${fg}`}><Icon size={17} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted-foreground">{label}</p>
                          <strong className="text-lg">{value}</strong>
                          {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base tracking-tight">Weekly leaderboard</CardTitle>
                    <CardDescription>Study time with your community</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {leaderboardEntries.length ? (
                      <LeaderboardBars entries={leaderboardEntries} userId={user.id} myRank={myRank} />
                    ) : (
                      <div className="rounded-xl border border-dashed p-4 text-xs leading-relaxed text-muted-foreground">
                        Leaderboard will appear when weekly study activity is available.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </section>
            </>
          ) : (
            <Card className="mb-4 border-border shadow-sm">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base tracking-tight">Session history</CardTitle>
                  <CardDescription className="mt-1">Review completed focus sessions</CardDescription>
                </div>
                <div className="relative w-full sm:max-w-xs">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by session date…" className="pl-9 text-xs" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table className="min-w-[540px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Start time</TableHead>
                        <TableHead className="text-right">Duration</TableHead>
                        <TableHead className="text-right">End time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessionRows.map((s) => {
                        const from = new Date(s.started_at)
                        const to = s.ended_at ? new Date(s.ended_at) : new Date(from.getTime() + duration(s) * 1000)
                        return (
                          <TableRow key={s.id}>
                            <TableCell className="text-xs font-medium">{dateLabel(from, { dateStyle: 'medium' })}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{dateLabel(from, { hour: 'numeric', minute: '2-digit' })}</TableCell>
                            <TableCell className="text-right text-xs font-semibold tabular-nums">{hm(duration(s))}</TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">{dateLabel(to, { hour: 'numeric', minute: '2-digit' })}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                  {!sessionRows.length && <div className="py-12 text-center text-sm text-muted-foreground">No sessions match this range and search.</div>}
                  {selected.length > sessionRows.length && <p className="mt-4 text-center text-xs text-muted-foreground">Showing {sessionRows.length} of {selected.length} sessions.</p>}
                </div>
              </CardContent>
            </Card>
          )}
        </AnimatedContent>

        <footer className="mt-6 flex flex-col justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span className="inline-flex items-center gap-1.5"><CalendarRange size={13} />Analytics from your saved study sessions</span>
          <span>Updated {dateLabel(new Date(), { hour: 'numeric', minute: '2-digit' })}</span>
        </footer>
      </div>
    </main>
  )
}