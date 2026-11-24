'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { WheelEvent as ReactWheelEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Download, FileUp, Flame, Leaf, List, Moon, Pencil, Palette, Plus, Settings, Sparkles, Sun, Trash2, Waves, X } from 'lucide-react'

type EntryType = 'leren' | 'toets' | 'notitie'
type Entry = { id: string; date: string; start: string; end: string; title: string; subject: string; type: EntryType; details?: string; estimatedTime?: string; completed?: boolean; order?: number }
type Period = { id: string; name: string; from: string; to: string; entries: Entry[] }

const subjectColors: Record<string, string> = { Engels: '#2f7f82', Geschiedenis: '#c87945', Frans: '#7d6ca8', Biologie: '#5d9272', Latijn: '#a75d6d', Nederlands: '#3d73a8', Wiskunde: '#b68c3f', Aardrijkskunde: '#6b8e96', Algemeen: '#7d8790' }
const defaultSubjects = Object.keys(subjectColors).filter((subject) => subject !== 'Algemeen')
const colorThemes = [['ocean', 'Ocean Blue'], ['midnight', 'Indigo Night'], ['ember', 'Burnt Coral'], ['forest', 'Forest Mint'], ['royal', 'Electric Orchid'], ['slate', 'Slate Cyan'], ['rose', 'Rose Quartz'], ['sunset', 'Golden Hour'], ['arctic', 'Arctic Sky'], ['mono', 'Monochrome']] as const
const uid = () => Math.random().toString(36).slice(2, 10)
const pad = (n: number) => String(n).padStart(2, '0')
const toDate = (value: string) => new Date(`${value}T12:00:00`)
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const datesBetween = (from: string, to: string) => { const days: string[] = []; const cursor = toDate(from); const end = toDate(to); while (cursor <= end) { days.push(iso(cursor)); cursor.setDate(cursor.getDate() + 1) } return days }
const nlDate = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' })

export default function Page() {
  const [plannerName, setPlannerName] = useState('Mijn toetsweek')
  const [from, setFrom] = useState(iso(new Date()))
  const [to, setTo] = useState(iso(new Date()))
  const [entries, setEntries] = useState<Entry[]>([])
  const [periods, setPeriods] = useState<Period[]>([])
  const [activePeriodId, setActivePeriodId] = useState('')
  const [selectedDate, setSelectedDate] = useState(iso(new Date()))
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Entry | null>(null)
  const [selectedWeekEntry, setSelectedWeekEntry] = useState<Entry | null>(null)
  const [viewMode, setViewMode] = useState<'day' | 'week'>('week')
  const [monthOffset, setMonthOffset] = useState(0)
  const lastMonthWheelAt = useRef(0)
  const [showPeriod, setShowPeriod] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [availableSubjects, setAvailableSubjects] = useState<string[]>(defaultSubjects)
  const [selectedFilters, setSelectedFilters] = useState<string[]>([])
  const [darkMode, setDarkMode] = useState(false)
  const [colorTheme, setColorTheme] = useState('ocean')
  const [newSubject, setNewSubject] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const skipInitialSave = useRef(true)
  const [isHydrated, setIsHydrated] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingComplete, setOnboardingComplete] = useState(false)
  const [onboardingStep, setOnboardingStep] = useState(1)
  const [onboardingSubjects, setOnboardingSubjects] = useState<string[]>(defaultSubjects)
  const [onboardingTheme, setOnboardingTheme] = useState('ocean')
  const [onboardingDarkMode, setOnboardingDarkMode] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('toetsweek-planner')
      if (saved) {
        const data = JSON.parse(saved)
        setOnboardingComplete(data.onboardingComplete !== false)
        const cleanName = (value?: string) => (value || 'Mijn toetsweek').replace(/toetsweekss/gi, 'toetsweek')
        const normalizeEntries = (value: unknown): Entry[] => Array.isArray(value) ? value.map((entry) => ({ ...(entry as Entry), estimatedTime: typeof (entry as Entry).estimatedTime === 'string' ? (entry as Entry).estimatedTime.trim() : '' })) : []
        const savedPeriods: Period[] = Array.isArray(data.periods) && data.periods.length > 0
          ? data.periods.map((period: Period) => ({ ...period, name: cleanName(period.name), entries: normalizeEntries(period.entries) }))
          : (data.from ? [{ id: data.activePeriodId || uid(), name: cleanName(data.plannerName), from: data.from, to: data.to, entries: normalizeEntries(data.entries) }] : [])
        setPeriods(savedPeriods)
        const active = savedPeriods.find((period) => period.id === data.activePeriodId) || savedPeriods[0]
        if (active) { setActivePeriodId(active.id); setFrom(active.from); setTo(active.to); setEntries(active.entries); setPlannerName(active.name) }
        else if (Array.isArray(data.entries)) setEntries(data.entries)
        if (data.selectedDate) setSelectedDate(data.selectedDate)
        else if (active) setSelectedDate(active.from)
        if (data.viewMode === 'day' || data.viewMode === 'week') setViewMode(data.viewMode)
        if (typeof data.darkMode === 'boolean') setDarkMode(data.darkMode)
        if (typeof data.colorTheme === 'string' && colorThemes.some(([id]) => id === data.colorTheme)) setColorTheme(data.colorTheme)
        if (Number.isInteger(data.monthOffset)) setMonthOffset(data.monthOffset)
        else {
          const savedFrom = active?.from || data.from || iso(new Date())
          const baseMonth = toDate(savedFrom)
          const currentMonth = new Date()
          setMonthOffset((currentMonth.getFullYear() - baseMonth.getFullYear()) * 12 + currentMonth.getMonth() - baseMonth.getMonth())
        }
        if (Array.isArray(data.selectedFilters)) setSelectedFilters(data.selectedFilters)
        if (Array.isArray(data.subjects)) setAvailableSubjects(data.subjects)
      }
    } catch {}
    setIsHydrated(true)
  }, [])
  useEffect(() => {
    if (isHydrated && !onboardingComplete) setShowOnboarding(true)
  }, [isHydrated, onboardingComplete])
  useEffect(() => {
    if (!isHydrated) return
    if (skipInitialSave.current) {
      skipInitialSave.current = false
      return
    }
    const currentPeriods = periods.map((period) => period.id === activePeriodId ? { ...period, name: plannerName, from, to, entries } : period)
    try {
      window.localStorage.setItem('toetsweek-planner', JSON.stringify({
        version: 2,
        from,
        to,
        entries,
        plannerName,
        periods: currentPeriods,
        activePeriodId,
        subjects: availableSubjects,
        selectedDate,
        viewMode,
        monthOffset,
        selectedFilters,
        darkMode,
        colorTheme,
        onboardingComplete,
      }))
    } catch (error) {
      console.error('[v0] Could not save planner data', error)
    }
  }, [isHydrated, from, to, entries, plannerName, periods, activePeriodId, availableSubjects, selectedDate, viewMode, monthOffset, selectedFilters, darkMode, colorTheme, onboardingComplete])
  useEffect(() => {
    if (!activePeriodId) return
    setPeriods((current) => current.map((period) => period.id === activePeriodId ? { ...period, name: plannerName, from, to, entries } : period))
  }, [activePeriodId, plannerName, from, to, entries])

  const days = useMemo(() => datesBetween(from, to), [from, to])
  const visibleDays = days.length ? days : [from]
  const eventDays = Array.from(new Set(entries.map((entry) => entry.date).filter((date): date is string => Boolean(date) && date >= iso(new Date())))).sort((a, b) => a.localeCompare(b))
  const dayList = eventDays
  const calendarMonth = new Date(`${from}T12:00:00`)
  calendarMonth.setDate(1)
  calendarMonth.setMonth(calendarMonth.getMonth() + monthOffset)
  const monthStartOffset = (calendarMonth.getDay() + 6) % 7
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate()
  const calendarDayCount = Math.ceil((monthStartOffset + daysInMonth) / 7) * 7
  const calendarStart = new Date(calendarMonth)
  calendarStart.setDate(1 - monthStartOffset)
  const calendarDays = Array.from({ length: calendarDayCount }, (_, index) => { const date = new Date(calendarStart); date.setDate(calendarStart.getDate() + index); return iso(date) })
  const monthTitle = new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(calendarMonth)
  const shiftMonth = (direction: number) => setMonthOffset((current) => current + direction)
  const handleCalendarWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaY) < 35 || Date.now() - lastMonthWheelAt.current < 650) return
    lastMonthWheelAt.current = Date.now()
    shiftMonth(event.deltaY > 0 ? 1 : -1)
  }
  const dayEntries = (date: string) => entries.filter((entry) => entry.date === date).sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.start.localeCompare(b.start))
  const filtered = (entry: Entry) => selectedFilters.length === 0 || selectedFilters.includes(entry.subject)
  const examCount = entries.filter((entry) => entry.type === 'toets').length
  const taskCount = entries.filter((entry) => entry.type === 'leren').length

  const openNewEntry = (date = selectedDate) => { setSelectedDate(date); setEditing(null); setModal(true) }
  const saveEntry = (value: Omit<Entry, 'id'> & { id?: string }) => {
    const nextEntry = { ...value, estimatedTime: value.type === 'leren' ? value.estimatedTime?.trim() || '' : '', id: value.id || uid() } as Entry
    setEntries((current) => {
      const nextEntries = value.id ? current.map((entry) => entry.id === value.id ? nextEntry : entry) : [...current, nextEntry]
      const nextPeriods = periods.map((period) => period.id === activePeriodId ? { ...period, name: plannerName, from, to, entries: nextEntries } : period)
      try {
        window.localStorage.setItem('toetsweek-planner', JSON.stringify({ version: 2, from, to, entries: nextEntries, plannerName, periods: nextPeriods, activePeriodId, subjects: availableSubjects, selectedDate: nextEntry.date, viewMode, monthOffset, selectedFilters }))
      } catch (error) {
        console.error('[v0] Could not save event', error)
      }
      return nextEntries
    })
    setSelectedDate(nextEntry.date)
    setModal(false)
    setEditing(null)
  }
  const moveEntry = (entryId: string, date: string, targetId?: string) => {
    setEntries((current) => {
      const source = current.find((entry) => entry.id === entryId)
      if (!source) return current
      const withoutSource = current.filter((entry) => entry.id !== entryId)
      const destination = withoutSource.filter((entry) => entry.date === date).sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.start.localeCompare(b.start))
      const targetIndex = targetId ? destination.findIndex((entry) => entry.id === targetId) : destination.length
      destination.splice(targetIndex < 0 ? destination.length : targetIndex, 0, { ...source, date })
      const orderedDestination = destination.map((entry, index) => ({ ...entry, order: index }))
      return withoutSource.filter((entry) => entry.date !== date).concat(orderedDestination)
    })
    setSelectedDate(date)
  }
  const removeEntry = (id: string) => { setEntries((current) => current.filter((entry) => entry.id !== id)); setModal(false); setEditing(null) }
  const toggleEntryComplete = (id: string) => setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, completed: !entry.completed } : entry))
  const exportPlan = () => { const blob = new Blob([JSON.stringify({ from, to, entries, plannerName, subjects: availableSubjects }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'mijn-toetsweek-planning.json'; link.click(); URL.revokeObjectURL(url) }
  const importPlan = (file?: File) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const data = JSON.parse(String(reader.result)); setFrom(data.from); setTo(data.to); setEntries(data.entries || []); setPlannerName(data.plannerName || 'Mijn toetsweek'); setAvailableSubjects(data.subjects || defaultSubjects); setSelectedDate(data.from) } catch { alert('Dit bestand kon niet worden gelezen.') } }; reader.readAsText(file) }
  const changeDate = (direction: number) => {
    const nextDate = new Date(`${selectedDate || from}T12:00:00`)
    nextDate.setDate(nextDate.getDate() + direction)
    setSelectedDate(iso(nextDate))
  }
  const handlePlannerKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return
    event.preventDefault()
    if (viewMode === 'week') shiftMonth(event.key === 'ArrowLeft' ? -1 : 1)
    else changeDate(event.key === 'ArrowLeft' ? -1 : 1)
  }
  const toggleFilter = (subject: string) => setSelectedFilters((current) => current.includes(subject) ? current.filter((item) => item !== subject) : [...current, subject])

  if (!isHydrated) {
    return <main className="planner-shell loading-screen" aria-live="polite" aria-busy="true">
      <div className="loading-card">
        <div className="loading-spinner" aria-hidden="true" />
        <strong>Planning laden</strong>
        <span>Even je opgeslagen planning ophalen...</span>
      </div>
    </main>
  }

  return <main className={`planner-shell theme-${colorTheme}${darkMode ? ' dark-mode' : ''}`} tabIndex={-1} onKeyDown={handlePlannerKeyDown}>
    <header className="topbar"><div className="brand"><div className="brand-mark"><CalendarDays size={18} /></div><div><strong>MijnToetsweek</strong></div></div><div className="top-actions"><button className="ghost-button" onClick={() => setShowSettings(true)} aria-label="MijnToetsweek beheren" title="MijnToetsweek beheren"><Settings size={16} /></button></div></header>
    {viewMode === 'week' ? <section className="week-view"><div className="day-header"><div><h2>Mijn planning</h2><p className="week-range">{monthTitle}</p></div><div className="week-actions"><div className="stats compact-stats"><div><strong>{examCount}</strong><span>toetsen</span></div><div><strong>{taskCount}</strong><span>leerwerk</span></div></div><button className="icon-button" onClick={() => shiftMonth(-1)} aria-label="Vorige maand"><ChevronLeft size={18} /></button><button className="icon-button" onClick={() => shiftMonth(1)} aria-label="Volgende maand"><ChevronRight size={18} /></button><button className="add-button" onClick={() => openNewEntry()}><Plus size={16} /> Toevoegen</button></div></div><div className="calendar-workspace"><aside className="calendar-sidebar"><MiniMonthCalendar days={calendarDays} today={iso(new Date())} onSelectDate={(date) => { setSelectedDate(date); setViewMode('day') }} /><section className="subject-sidebar"><p className="eyebrow">Vakken</p><button className={selectedFilters.length === 0 ? 'subject-filter active' : 'subject-filter'} onClick={() => setSelectedFilters([])}>Alle vakken</button>{availableSubjects.map((subject) => <button key={subject} className={selectedFilters.includes(subject) ? 'subject-filter active' : 'subject-filter'} onClick={() => toggleFilter(subject)}><span className="subject-dot" />{subject}</button>)}</section></aside><div className="calendar-main" onWheel={handleCalendarWheel}><div className="week-layout"><MonthCalendar days={calendarDays} today={iso(new Date())} entries={entries.filter(filtered)} onSelectDate={(date) => { setSelectedDate(date); setViewMode('day') }} onAdd={(date) => openNewEntry(date)} onSelectEntry={setSelectedWeekEntry} onMove={moveEntry} />{selectedWeekEntry && <EntryDetails entry={selectedWeekEntry} onEdit={() => { setEditing(selectedWeekEntry); setSelectedDate(selectedWeekEntry.date); setModal(true) }} onClose={() => setSelectedWeekEntry(null)} />}</div></div></div></section> : <div className="workspace"><button className="back-to-week" onClick={() => setViewMode('week')}><ChevronLeft size={16} /> Terug naar weekoverzicht</button><aside className="sidebar"><div className="sidebar-heading"><div><h2>Jouw planning</h2></div><span className="count-pill">{eventDays.length}</span></div><div className="day-list">{dayList.map((date) => { const count = dayEntries(date).length; const hasExam = entries.some((entry) => entry.date === date && entry.type === 'toets'); return <button className={`day-row ${selectedDate === date ? 'active' : ''}`} key={date} onClick={() => setSelectedDate(date)}><span className="day-number">{toDate(date).getDate()}</span><span className="day-copy"><strong>{nlDate.format(toDate(date)).split(' ')[0]}</strong><small>{shortDate.format(toDate(date))}{hasExam && <b>Toets</b>}</small></span><span className="day-count">{count || ''}</span></button> })}</div></aside><section className="day-view"><div className="day-header"><div>{selectedDate === iso(new Date()) && <p className="eyebrow">Vandaag</p>}<h2>{nlDate.format(toDate(selectedDate))}</h2></div><div className="day-nav"><button onClick={(event) => { event.stopPropagation(); changeDate(-1) }} aria-label="Vorige dag"><ChevronLeft size={18} /></button><button onClick={(event) => { event.stopPropagation(); changeDate(1) }} aria-label="Volgende dag"><ChevronRight size={18} /></button><button className="add-button" onClick={() => openNewEntry()}><Plus size={16} /> Toevoegen</button></div></div><DayEntries entries={dayEntries(selectedDate)} onEdit={(entry) => { setEditing(entry); setModal(true) }} onToggleComplete={toggleEntryComplete} onMove={moveEntry} /></section></div>}
    {showOnboarding && <OnboardingModal step={onboardingStep} setStep={setOnboardingStep} subjects={onboardingSubjects} setSubjects={setOnboardingSubjects} theme={onboardingTheme} setTheme={(value) => { setOnboardingTheme(value); setColorTheme(value) }} darkMode={onboardingDarkMode} setDarkMode={(value) => { setOnboardingDarkMode(value); setDarkMode(value) }} onFinish={() => { setAvailableSubjects(onboardingSubjects); setColorTheme(onboardingTheme); setDarkMode(onboardingDarkMode); setOnboardingComplete(true); setShowOnboarding(false) }} />}
    {showSettings && <SettingsModal subjects={availableSubjects} newSubject={newSubject} setNewSubject={setNewSubject} setSubjects={setAvailableSubjects} onExport={exportPlan} onImport={() => fileRef.current?.click()} darkMode={darkMode} setDarkMode={setDarkMode} colorTheme={colorTheme} setColorTheme={setColorTheme} onClose={() => setShowSettings(false)} />}<input ref={fileRef} type="file" accept="application/json" hidden onChange={(event) => importPlan(event.target.files?.[0])} />
    {modal && <EntryModal subjects={availableSubjects} entry={editing} date={selectedDate} onSave={saveEntry} onDelete={editing ? () => removeEntry(editing.id) : undefined} onClose={() => { setModal(false); setEditing(null) }} />}
  </main>
}

function DayEntries({ entries, onEdit, onToggleComplete, onMove }: { entries: Entry[]; onEdit: (entry: Entry) => void; onToggleComplete: (id: string) => void; onMove: (entryId: string, date: string, targetId?: string) => void }) { const orderedEntries = [...entries].sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.start.localeCompare(b.start)); return <div className="entry-list" onDragEnter={(event) => { event.preventDefault(); event.currentTarget.classList.add('drag-target') }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) event.currentTarget.classList.remove('drag-target') }} onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('drag-target') }}>{orderedEntries.length ? orderedEntries.map((entry) => <EntryCard key={entry.id} entry={entry} onEdit={() => onEdit(entry)} onToggleComplete={onToggleComplete} onMove={onMove} />) : <div className="empty-state"><strong>Nog niets gepland</strong><span>Voeg een toets, leerwerk of algemene notitie toe.</span></div>}</div> }
function EntryCard({ entry, onEdit, onToggleComplete, onMove }: { entry: Entry; onEdit: () => void; onToggleComplete?: (id: string) => void; onMove?: (entryId: string, date: string, targetId?: string) => void }) { return <button className={`entry-card type-${entry.type}${entry.type !== 'leren' ? ' no-estimate' : ''}${entry.completed ? ' completed' : ''}`} draggable onDragStart={(event) => { event.stopPropagation(); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', entry.id); event.currentTarget.classList.add('dragging') }} onDragEnd={() => { document.querySelectorAll('.drag-target, .dragging').forEach((element) => element.classList.remove('drag-target', 'dragging')) }} onDragOver={(event) => { if (onMove) { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'move' } }} onDrop={(event) => { if (onMove) { event.preventDefault(); event.stopPropagation(); const sourceId = event.dataTransfer.getData('text/plain'); if (sourceId && sourceId !== entry.id) onMove(sourceId, entry.date, entry.id) } }} onClick={onEdit}>{onToggleComplete && <input className="entry-check" type="checkbox" checked={Boolean(entry.completed)} aria-label={`${entry.title} afgerond`} onChange={() => onToggleComplete(entry.id)} onClick={(event) => event.stopPropagation()} /> }{entry.type === 'leren' && <div className="entry-time"><span className="estimated-label">Geschatte tijd:</span><span className="estimated-value">{entry.estimatedTime && entry.estimatedTime.trim() ? entry.estimatedTime.trim() : 'Niet opgegeven'}</span></div>}<div className="entry-line" style={{ backgroundColor: 'var(--teal)' }} /><div className="entry-content">{entry.type === 'toets' ? <><div className="entry-meta"><span className="type-label">{entry.date === iso(new Date()) ? 'VANDAAG' : 'TOETS'}</span><span className="subject-label toets-subject" style={{ color: subjectColors[entry.subject] || subjectColors.Algemeen }}>{entry.subject}</span></div><h3 className="toets-title">{entry.title}</h3></> : <><div className="entry-meta"><span className="type-label">{entry.type === 'leren' ? 'LEERWERK' : 'ALGEMEEN'}</span><span className="subject-label" style={{ color: subjectColors[entry.subject] || subjectColors.Algemeen }}>{entry.subject}</span></div><h3>{entry.title}</h3></>}{entry.details && <p>{entry.details}</p>}</div><ChevronRight className="entry-chevron" size={18} /></button> }
function EntryDetails({ entry, onEdit, onClose }: { entry: Entry; onEdit: () => void; onClose: () => void }) { return <aside className={`week-detail-panel type-${entry.type}`}><div className="week-detail-head"><div><p className="eyebrow">{entry.date === iso(new Date()) ? 'Vandaag' : entry.type === 'toets' ? 'Toets' : entry.type === 'leren' ? 'Leerwerk' : 'Notitie'}</p><h3>{entry.title}</h3></div><button className="icon-button" onClick={onClose} aria-label="Details sluiten"><X size={15} /></button></div><dl className="week-detail-list"><div><dt>Datum</dt><dd>{nlDate.format(toDate(entry.date))}</dd></div><div><dt>Geschatte tijd</dt><dd>{entry.estimatedTime?.trim() || 'Niet opgegeven'}</dd></div>{entry.type !== 'notitie' && <div><dt>Vak</dt><dd>{entry.subject}</dd></div>}</dl>{entry.details && <div className="week-detail-notes"><span>Details</span><p>{entry.details}</p></div>}<button className="primary-button week-detail-edit" onClick={onEdit}><Pencil size={14} /> Bewerken</button></aside> }

function MiniMonthCalendar({ days, today, onSelectDate }: { days: string[]; today: string; onSelectDate: (date: string) => void }) { const month = toDate(days[Math.floor(days.length / 2)]); const start = new Date(month.getFullYear(), month.getMonth(), 1); start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); const dates = Array.from({ length: 42 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); return iso(date) }); return <section className="mini-calendar"><div className="mini-calendar-heading"><strong>{new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(month)}</strong><span>‹　›</span></div><div className="mini-weekdays">{['M','D','W','D','V','Z','Z'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div><div className="mini-days">{dates.map((date) => <button key={date} className={`${toDate(date).getMonth() === month.getMonth() ? '' : 'muted'} ${date === today ? 'today' : ''}`} onClick={() => onSelectDate(date)}>{toDate(date).getDate()}</button>)}</div></section> }

function MonthCalendar({ days, today, entries, onSelectDate, onAdd, onSelectEntry, onMove }: { days: string[]; today: string; entries: Entry[]; onSelectDate: (date: string) => void; onAdd: (date: string) => void; onSelectEntry: (entry: Entry) => void; onMove: (entryId: string, date: string, targetId?: string) => void }) { return <div className="calendar-grid">{days.map((date) => { const items = entries.filter((entry) => entry.date === date); const exams = items.filter((entry) => entry.type === 'toets'); const learning = items.filter((entry) => entry.type === 'leren'); const general = items.filter((entry) => entry.type === 'notitie'); const renderItems = (group: Entry[], isExams: boolean = false) => group.map((entry) => <button className={`calendar-item type-${entry.type}`} key={entry.id} draggable onDragStart={(event) => { event.stopPropagation(); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', entry.id) }} onDragEnter={(event) => { event.preventDefault(); event.currentTarget.classList.add('drag-target') }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) event.currentTarget.classList.remove('drag-target') }} onDragOver={(event) => { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'move'; event.currentTarget.classList.add('drag-target') }} onDrop={(event) => { event.preventDefault(); event.stopPropagation(); event.currentTarget.classList.remove('drag-target'); const entryId = event.dataTransfer.getData('text/plain'); if (entryId && entryId !== entry.id) onMove(entryId, date, entry.id) }} onClick={(event) => { event.stopPropagation(); onSelectEntry(entry) }}>{isExams ? <><span className="toets-subject">{entry.subject}</span><small className="toets-title">{entry.title}</small></> : <><span>{entry.title}</span><small>{entry.subject}</small></>}</button>); return <div className={`calendar-day${date === today ? ' today' : ''}`} key={date} onClick={() => onSelectDate(date)} onDragEnter={(event) => { event.preventDefault(); event.currentTarget.classList.add('drag-target') }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) event.currentTarget.classList.remove('drag-target') }} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; event.currentTarget.classList.add('drag-target') }} onDrop={(event) => { event.preventDefault(); event.currentTarget.classList.remove('drag-target'); const entryId = event.dataTransfer.getData('text/plain'); if (entryId) onMove(entryId, date) }}><div className="calendar-day-head" onClick={() => onSelectDate(date)}><strong className={date === today ? 'today-number' : 'calendar-number'}>{toDate(date).getDate()}</strong><span>{nlDate.format(toDate(date)).split(' ')[0]}</span><button className="calendar-add" onClick={(event) => { event.stopPropagation(); onAdd(date) }} aria-label={`Item toevoegen op ${date}`}><Plus size={14} /></button></div><div className="calendar-items">{items.length ? <>{exams.length > 0 && <div className="calendar-group calendar-group-exams"><span className="calendar-group-label">Toetsen</span>{renderItems(exams, true)}</div>}{learning.length > 0 && <div className="calendar-group calendar-group-learning"><span className="calendar-group-label">Leerwerk</span>{renderItems(learning)}</div>}{general.length > 0 && <div className="calendar-group calendar-group-general"><span className="calendar-group-label">Algemeen</span>{renderItems(general)}</div>}</> : <span className="calendar-empty">—</span>}</div></div>})}</div> }
function OnboardingModal({ step, setStep, subjects, setSubjects, theme, setTheme, darkMode, setDarkMode, onFinish }: { step: number; setStep: (value: number) => void; subjects: string[]; setSubjects: (value: string[]) => void; theme: string; setTheme: (value: string) => void; darkMode: boolean; setDarkMode: (value: boolean) => void; onFinish: () => void }) { const [subject, setSubject] = useState(''); const addSubject = () => { const value = subject.trim(); if (value && !subjects.includes(value)) setSubjects([...subjects, value]); setSubject('') }; return <div className="modal-backdrop onboarding-backdrop"><section className="modal onboarding-modal" aria-labelledby="onboarding-title"><div className="onboarding-progress" aria-label={`Stap ${step} van 3`}>{[1, 2, 3].map((item) => <span key={item} className={item <= step ? 'active' : ''} />)}</div>{step === 1 && <div className="onboarding-step"><p className="eyebrow">Welkom</p><h2 id="onboarding-title">Welkom bij MijnToetsweek</h2><p>Plan je toetsen, leerwerk en algemene notities overzichtelijk op één plek.</p><button className="add-button onboarding-next" onClick={() => setStep(2)}>Aan de slag <ChevronRight size={16} /></button></div>}{step === 2 && <div className="onboarding-step"><p className="eyebrow">Stap 2</p><h2 id="onboarding-title">Wil je nog vakken toevoegen?</h2><p>Je kunt later altijd meer vakken toevoegen in MijnToetsweek beheren.</p><div className="onboarding-subject-input"><input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Bijv. Scheikunde" onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); addSubject() } }} /><button className="icon-button" onClick={addSubject} aria-label="Vak toevoegen"><Plus size={16} /></button></div>{subjects.length > 0 && <div className="onboarding-chips" aria-label="Geselecteerde vakken">{subjects.map((item) => <button type="button" key={item} onClick={() => setSubjects(subjects.filter((value) => value !== item))}>{item} <span aria-hidden="true">×</span></button>)}</div>}<div className="onboarding-actions"><button type="button" className="ghost-button" onClick={() => setStep(1)}>Terug</button><div className="onboarding-actions-right"><button type="button" className="ghost-button" onClick={() => setStep(3)}>Overslaan</button><button type="button" className="add-button" onClick={() => setStep(3)}>Doorgaan <ChevronRight size={16} /></button></div></div></div>}{step === 3 && <div className="onboarding-step"><p className="eyebrow">Stap 3</p><h2 id="onboarding-title">Maak MijnToetsweek eigen</h2><p>Kies een kleurthema en bepaal of je donkere modus wilt gebruiken.</p><div className="onboarding-theme-grid">{colorThemes.map(([id, label]) => <button type="button" key={id} aria-pressed={theme === id} className={theme === id ? 'selected' : ''} onClick={() => setTheme(id)}><span className={`theme-swatch theme-swatch-${id}`} aria-hidden="true" style={{ color: '#ffffff', backgroundColor: id === 'ocean' ? '#2f66e8' : id === 'midnight' ? '#4038ad' : id === 'ember' ? '#c9460b' : id === 'forest' ? '#168344' : id === 'royal' ? '#8c32e8' : id === 'slate' ? '#0995b3' : id === 'rose' ? '#c31245' : id === 'sunset' ? '#c25a08' : id === 'arctic' ? '#0d72a8' : '#344256' }}>{id === 'ocean' ? <Waves size={14} strokeWidth={2.5} /> : id === 'midnight' ? <Moon size={14} strokeWidth={2.5} /> : id === 'ember' ? <Flame size={14} strokeWidth={2.5} /> : id === 'forest' ? <Leaf size={14} strokeWidth={2.5} /> : id === 'royal' ? <Sparkles size={14} strokeWidth={2.5} /> : id === 'slate' ? <Palette size={14} strokeWidth={2.5} /> : id === 'rose' ? <Sparkles size={14} strokeWidth={2.5} /> : id === 'sunset' ? <Sun size={14} strokeWidth={2.5} /> : id === 'arctic' ? <Waves size={14} strokeWidth={2.5} /> : <Palette size={14} strokeWidth={2.5} />}</span>{label}</button>)}</div><label className="theme-toggle onboarding-dark-toggle"><span>Donkere modus</span><input type="checkbox" checked={darkMode} onChange={(event) => setDarkMode(event.target.checked)} /><span className="toggle-track" aria-hidden="true"><span /></span></label><div className="onboarding-actions"><button className="ghost-button" onClick={() => setStep(2)}>Terug</button><button className="add-button" onClick={onFinish}>Mijn planning openen <ChevronRight size={16} /></button></div></div>}</section></div> }

function SettingsModal({ subjects, newSubject, setNewSubject, setSubjects, onExport, onImport, darkMode, setDarkMode, colorTheme, setColorTheme, onClose }: { subjects: string[]; newSubject: string; setNewSubject: (value: string) => void; setSubjects: (value: string[]) => void; onExport: () => void; onImport: () => void; darkMode: boolean; setDarkMode: (value: boolean) => void; colorTheme: string; setColorTheme: (value: string) => void; onClose: () => void }) { const add = () => { const value = newSubject.trim(); if (!value || subjects.includes(value)) return; setSubjects([...subjects, value]); setNewSubject('') }; return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal"><div className="modal-head"><div><h2>MijnToetsweek beheren</h2></div><button className="icon-button" onClick={onClose} aria-label="Sluiten"><X size={18} /></button></div><div className="settings-section"><p className="eyebrow">Vakken beheren</p><div className="subject-list">{subjects.map((subject) => <div className="subject-manage-row" key={subject}><span>{subject}</span><button onClick={() => setSubjects(subjects.filter((item) => item !== subject))} aria-label={`${subject} verwijderen`}><Trash2 size={13} /></button></div>)}</div><div className="subject-add"><input value={newSubject} onChange={(event) => setNewSubject(event.target.value)} placeholder="Nieuw vak" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add() } }} /><button onClick={add} aria-label="Vak toevoegen"><Plus size={15} /></button></div></div><div className="settings-section theme-setting"><p className="eyebrow">Weergave</p><label className="theme-toggle"><span>Donkere modus</span><input type="checkbox" checked={darkMode} onChange={(event) => setDarkMode(event.target.checked)} /><span className="toggle-track" aria-hidden="true"><span /></span></label></div><div className="settings-section theme-setting"><p className="eyebrow">Kleurthema</p><div className="theme-grid">{colorThemes.map(([id, label]) => <button key={id} type="button" className={`theme-swatch theme-${id}${colorTheme === id ? ' selected' : ''}`} onClick={() => setColorTheme(id)}><span className="theme-swatch-dot" aria-hidden="true" /><span>{label}</span></button>)}</div></div><div className="settings-actions"><button className="ghost-button" onClick={onImport}><FileUp size={16} /> Importeren</button><button className="ghost-button" onClick={onExport}><Download size={16} /> Exporteren</button></div></section></div> }
function PeriodModal({ name, from, to, onClose, onCreate }: { name: string; from: string; to: string; onClose: () => void; onCreate: (name: string, from: string, to: string) => void }) { const [form, setForm] = useState({ name, from, to }); return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><form className="modal" onSubmit={(event) => { event.preventDefault(); if (form.name.trim() && form.from && form.to) onCreate(form.name.trim(), form.from, form.to) }}><div className="modal-head"><div><p className="eyebrow">Nieuwe toetsweek</p><h2>Toetsweek toevoegen</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Sluiten"><X size={18} /></button></div><div className="form-grid"><label className="full">Naam<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Bijv. Toetsweek december" /></label><label>Van<input type="date" value={form.from} onChange={(event) => setForm({ ...form, from: event.target.value })} /></label><label>Tot<input type="date" min={form.from} value={form.to} onChange={(event) => setForm({ ...form, to: event.target.value })} /></label></div><div className="modal-actions"><button type="button" className="ghost-button" onClick={onClose}>Annuleren</button><button className="add-button" type="submit" disabled={!form.title.trim()}><Plus size={16} /> Toevoegen</button></div></form></div> }
function EntryModal({ subjects, entry, date, onSave, onDelete, onClose }: { subjects: string[]; entry: Entry | null; date: string; onSave: (entry: Omit<Entry, 'id'> & { id?: string }) => void; onDelete?: () => void; onClose: () => void }) { const [form, setForm] = useState({ date: entry?.date || date, start: entry?.start || '16:00', end: entry?.end || '17:00', title: entry?.title || '', subject: entry?.subject || '', type: entry?.type || 'leren' as EntryType, details: entry?.details || '', estimatedTime: entry?.estimatedTime || '' }); return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><form className="modal" onSubmit={(event) => { event.preventDefault(); if (form.title.trim() && (form.type === 'notitie' || form.subject.trim())) onSave({ ...form, title: form.title.trim(), id: entry?.id }) }}><div className="modal-head"><div><h2>{entry ? 'Planning aanpassen' : 'Aan je planning toevoegen'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Sluiten"><X size={18} /></button></div><div className="form-grid"><label>Datum<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>{form.type === 'leren' && <label htmlFor="estimated-time">Geschatte tijd<input id="estimated-time" type="text" value={form.estimatedTime} onChange={(event) => setForm({ ...form, estimatedTime: event.target.value })} placeholder="Bijv. 45 minuten" /></label>}<label>Soort<select value={form.type} onChange={(event) => { const type = event.target.value as EntryType; setForm({ ...form, type, subject: type === 'notitie' ? 'Algemeen' : form.subject === 'Algemeen' ? '' : form.subject }) }}><option value="leren">Leerwerk</option><option value="toets">Toets</option><option value="notitie">Algemeen</option></select></label>{form.type !== 'notitie' && <label>Vak<select value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })}><option value="">Selecteer vak</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>}<label className="full">Titel<input autoFocus value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Wat wil je plannen?" /></label><label className="full">Details<textarea value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} placeholder="Optioneel" /></label></div><div className="modal-actions">{onDelete && <button type="button" className="delete-button" onClick={onDelete}><Trash2 size={15} /> Verwijderen</button>}<span /><button type="button" className="ghost-button" onClick={onClose}>Annuleren</button><button className="add-button" type="submit">Opslaan</button></div></form></div> }
