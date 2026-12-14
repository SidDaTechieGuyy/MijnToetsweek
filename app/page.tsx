'use client'

import { usePlannerDrag } from './use-planner-drag'
import { LanguageContext, LanguageSwitch, translations, useLanguage, type Language } from './language'
import { createContext, useContext, type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MousePointer2, Pause, Play, RotateCcw, Waves, Droplets, Leaf, Sun, Moon, Flame, Cherry, Flower2, Layers, CalendarDays, ChevronLeft, ChevronRight, Download, FileUp, List, Pencil, Plus, Settings, Trash2, X } from 'lucide-react'

type EntryType = 'leren' | 'toets' | 'notitie'
type Entry = { id: string; date: string; start: string; end: string; title: string; subject: string; type: EntryType; details?: string; estimatedTime?: string; completed?: boolean; order?: number }
type Period = { id: string; name: string; from: string; to: string; entries: Entry[] }

type SubjectColors = Record<string, string>
const subjectColors: SubjectColors = {
  Engels: '#8651cb', Geschiedenis: '#d56821', Frans: '#c83e71', Biologie: '#28864a',
  Latijn: '#9e693f', Nederlands: '#078987', Wiskunde: '#3569d4', Aardrijkskunde: '#bc8a15',
  Algemeen: '#728096',
}
// Compare colors in OKLab so a small RGB difference does not count as a new hue.
function toLab(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.41222147*r + 0.53633254*g + 0.05144599*b)
  const m = Math.cbrt(0.2119035*r + 0.68069955*g + 0.10739696*b)
  const s = Math.cbrt(0.08830246*r + 0.28171884*g + 0.6299787*b)
  return [0.210454*l + 0.793618*m - 0.004072*s, 1.977998*l - 2.428592*m + 0.450594*s, 0.025904*l + 0.782772*m - 0.808676*s]
}

const candidates = Array.from({ length: 180 }, (_, i) => {
  const angle = (i % 60) * Math.PI / 30
  const base = [106, 133, 161][Math.floor(i / 60)]
  const rgb = [0, -2, 2].map(n => Math.round(base + 88 * Math.cos(angle + n * Math.PI / 3)))
  const hex = '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('')
  return { hex, lab: toLab(hex) }
})

function nextColor(used: Set<string>) {
  const existing = Array.from(used, toLab)
  let best = ''
  let score = -1
  for (const { hex, lab } of candidates) {
    if (used.has(hex)) continue
    let nearest = Infinity
    for (const other of existing) {
      const distance = 0.4 * (lab[0]-other[0])**2 + (lab[1]-other[1])**2 + (lab[2]-other[2])**2
      nearest = Math.min(nearest, distance)
      if (nearest <= score) break
    }
    if (nearest > score) { best = hex; score = nearest }
  }
  if (best) return best
  // Keep colors unique even when an unusually large import exhausts the palette.
  for (let i = 1; i <= 0xffffff; i++) {
    const hex = '#' + ((i * 0x9e3779) % 0x1000000).toString(16).padStart(6, '0')
    if (!used.has(hex)) return hex
  }
  return subjectColors.Algemeen
}
const SubjectContext = createContext(subjectColors)

function assignColors(subjects: string[], saved: unknown): SubjectColors {
  const colors: SubjectColors = Object.create(null)
  if (saved && typeof saved === 'object') {
    for (const [name, color] of Object.entries(saved)) {
      if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) colors[name] = color
    }
  }
  for (const name of Object.keys(subjectColors)) colors[name] ??= subjectColors[name]
  const used = new Set(Object.values(colors).map(color => color.toLowerCase()))
  for (const name of subjects) {
    if (colors[name]) continue
    colors[name] = nextColor(used)
    used.add(colors[name])
  }
  return colors
}

function subjectStyle(colors: SubjectColors, name: string) {
  return { '--subject': colors[name] || colors.Algemeen } as CSSProperties
}

function SubjectDot({ name }: { name: string }) {
  const colors = useContext(SubjectContext)
  return <i aria-hidden="true" className="subject-dot" style={subjectStyle(colors, name)} />
}
const defaultSubjects = Object.keys(subjectColors).filter((subject) => subject !== 'Algemeen')
const colorThemes = [
  ['ocean', 'Ocean Blue', Waves], ['slate', 'Lagoon', Droplets],
  ['forest', 'Matcha', Leaf], ['sunset', 'Honey Gold', Sun],
  ['ember', 'Paprika', Flame], ['rose', 'Wild Berry', Cherry],
  ['royal', 'Iris', Flower2], ['mono', 'Graphite', Layers],
] as const
const uid = () => Math.random().toString(36).slice(2, 10)
const pad = (n: number) => String(n).padStart(2, '0')
const toDate = (value: string) => new Date(`${value}T12:00:00`)
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const datesBetween = (from: string, to: string) => { const days: string[] = []; const cursor = toDate(from); const end = toDate(to); while (cursor <= end) { days.push(iso(cursor)); cursor.setDate(cursor.getDate() + 1) } return days }
function subjectName(name: string, t: (key:string) => string) {
  return Object.hasOwn(subjectColors, name) ? t(name) : name
}

function TabIcon({theme}: {theme:string}) {
  return <link key={theme} rel="icon" type="image/png" sizes="32x32" href={`/favicons/${theme}.png`} />
}

function PlannerCredit() {
  const { t } = useLanguage()
  return <footer className="planner-credit">{t('Gemaakt met')} <span role="img" aria-label={t('liefde')}>♥</span> {t('door')} Shivasiddharth</footer>
}

function Brand({theme}: {theme:string}) {
  return <div className="brand">
    <TabIcon theme={theme}/>
    <div className="brand-mark"><CalendarDays size={18}/></div>
    <div><strong>MijnToetsweek</strong></div>
  </div>
}

function ModePicker({darkMode, onChange}: {darkMode:boolean; onChange:(dark:boolean)=>void}) {
  const {t} = useLanguage()
  return <div className="mode-picker" role="radiogroup" aria-label={t('Weergave')}>
    {([[false, Sun, 'Licht'], [true, Moon, 'Donker']] as const).map(([dark, Icon, label]) =>
      <label key={label}>
        <input type="radio" name="appearance" value={dark ? 'dark' : 'light'}
          checked={darkMode === dark} onChange={()=>onChange(dark)}/>
        <span><Icon size={16} aria-hidden="true"/>{t(label)}</span>
      </label>
    )}
  </div>
}
function useCompactPlanner() {
  const [compact, setCompact] = useState(false)
  useLayoutEffect(() => {
    const media = window.matchMedia('(max-width: 900px)')
    const update = () => setCompact(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return compact
}

export default function Page() {
  const compact = useCompactPlanner()
  const [language, setLanguage] = useState<Language>('nl')
  const { t, shortDate } = useMemo(() => translations(language), [language])
  useEffect(() => { document.documentElement.lang = language }, [language])
  function changeLanguage(value: Language) {
    setLanguage(value)
    try { localStorage.setItem('mijntoetsweek-language', value) } catch {}
  }
  function replay() {
    setShowSettings(false)
    setOnboardingStep(1)
    setOnboardingSubjects(availableSubjects)
    setOnboardingTheme(colorTheme)
    setOnboardingDarkMode(modeChoice)
    setShowOnboarding(true)
  }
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
  const agendaScroll = useRef(0)
  useLayoutEffect(() => {
    if (compact) window.scrollTo(0, viewMode === 'day' ? 0 : agendaScroll.current)
  }, [viewMode, compact])
  const [weekOffset, setWeekOffset] = useState(0)
  const [showPeriod, setShowPeriod] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [availableSubjects, setAvailableSubjects] = useState<string[]>(defaultSubjects)
  const [savedColors, setSavedColors] = useState<SubjectColors>(subjectColors)
  const colors = useMemo(() => assignColors(availableSubjects, savedColors), [availableSubjects, savedColors])
  const [selectedFilters, setSelectedFilters] = useState<string[]>([])
  const [systemDark, setSystemDark] = useState(false)
  const [modeChoice, setDarkMode] = useState<boolean | null>(null)
  const darkMode = modeChoice ?? systemDark
  const [colorTheme, setColorTheme] = useState('ocean')
  const [newSubject, setNewSubject] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const skipInitialSave = useRef(true)
  const [storageError, setStorageError] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingComplete, setOnboardingComplete] = useState(false)
  const [onboardingStep, setOnboardingStep] = useState(1)
  const [onboardingSubjects, setOnboardingSubjects] = useState<string[]>(defaultSubjects)
  const [onboardingTheme, setOnboardingTheme] = useState('ocean')
  const [onboardingChoice, setOnboardingDarkMode] = useState<boolean | null>(null)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setSystemDark(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    try {
      if (localStorage.getItem('mijntoetsweek-language') === 'en') setLanguage('en')
      const saved = localStorage.getItem('toetsweek-planner')
      if (saved !== null) {
        const data = JSON.parse(saved)
        if (!data || (!Array.isArray(data.entries) && !Array.isArray(data.periods))) {
          throw new Error('Unrecognized planner data')
        }
        // Keep the original pre-upgrade JSON in this browser, including all periods.
        const backupKey = 'toetsweek-planner:before-subject-colors'
        if (!data.subjectColors && localStorage.getItem(backupKey) === null) {
          localStorage.setItem(backupKey, saved)
        }
        setOnboardingComplete(data.onboardingComplete !== false)
        const cleanName = (value?: string) => (value || 'Mijn toetsweek').replace(/toetsweekss/gi, 'toetsweek')
        const normalizeEntries = (value: unknown): Entry[] => Array.isArray(value) ? value.map((entry) => ({ ...(entry as Entry), estimatedTime: typeof (entry as Entry).estimatedTime === 'string' ? (entry as Entry).estimatedTime?.trim() : '' })) : []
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
        if (typeof data.darkMode === 'boolean') {
          setDarkMode(data.darkMode)
          setOnboardingDarkMode(data.darkMode)
        }
        const theme = data.colorTheme === 'midnight' ? 'royal' : data.colorTheme === 'arctic' ? 'ocean' : data.colorTheme
        if (colorThemes.some(([id]) => id === theme)) {
          setColorTheme(theme)
          setOnboardingTheme(theme)
        }
        if (Number.isInteger(data.weekOffset)) setWeekOffset(data.weekOffset)
        if (Array.isArray(data.selectedFilters)) setSelectedFilters(data.selectedFilters)
        setSavedColors(assignColors(data.subjects || defaultSubjects, data.subjectColors))
        if (Array.isArray(data.subjects)) {
          setAvailableSubjects(data.subjects)
          setOnboardingSubjects(data.subjects)
        }
      }
    } catch {
      setStorageError(true)
      return
    }
    setIsHydrated(true)
  }, [])
  useEffect(() => {
    if (!isHydrated) return
    const today = new Date()
    const monday = new Date(today)
    monday.setHours(12, 0, 0, 0)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    const base = toDate(from)
    base.setDate(base.getDate() - ((base.getDay() + 6) % 7))
    setWeekOffset(Math.round((monday.getTime() - base.getTime()) / 604800000))
  }, [isHydrated, from])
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
        subjectColors: colors, subjects: availableSubjects,
        selectedDate,
        viewMode,
        weekOffset,
        selectedFilters,
        darkMode: modeChoice,
        colorTheme,
        onboardingComplete,
      }))
    } catch (error) {
      setStorageError(true)
    }
  }, [isHydrated, from, to, entries, plannerName, periods, activePeriodId, availableSubjects, colors, selectedDate, viewMode, weekOffset, selectedFilters, modeChoice, colorTheme, onboardingComplete])
  useEffect(() => {
    if (!activePeriodId) return
    setPeriods((current) => current.map((period) => period.id === activePeriodId ? { ...period, name: plannerName, from, to, entries } : period))
  }, [activePeriodId, plannerName, from, to, entries])

  const days = useMemo(() => datesBetween(from, to), [from, to])
  const visibleDays = days.length ? days : [from]


  const weekStart = new Date(`${from}T12:00:00`); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7) + weekOffset * 7)
  const weekDays = Array.from({ length: 14 }, (_, index) => { const date = new Date(weekStart); date.setDate(weekStart.getDate() + index); return iso(date) })
    const shiftWeek = (direction: number) => setWeekOffset((current) => current + direction)

  const filtered = (entry: Entry) => selectedFilters.length === 0 || selectedFilters.includes(entry.subject)
  const examCount = entries.filter((entry) => entry.type === 'toets').length
  const taskCount = entries.filter((entry) => entry.type === 'leren').length

  const openNewEntry = (date = selectedDate) => { setSelectedDate(date); setEditing(null); setModal(true) }
  const saveEntry = (value: Omit<Entry, 'id'> & { id?: string }) => {
    const nextEntry = { ...value, estimatedTime: value.type === 'leren' ? value.estimatedTime?.trim() || '' : '', id: value.id || uid() } as Entry
    const nextSelectedFilters = !value.id && selectedFilters.length > 0 && !selectedFilters.includes(nextEntry.subject) ? [] : selectedFilters
    if (nextSelectedFilters !== selectedFilters) setSelectedFilters(nextSelectedFilters)
    setEntries((current) => {
      const nextEntries = value.id ? current.map((entry) => entry.id === value.id ? { ...entry, ...nextEntry } : entry) : [...current, nextEntry]
      const nextPeriods = periods.map((period) => period.id === activePeriodId ? { ...period, name: plannerName, from, to, entries: nextEntries } : period)
      try {
        window.localStorage.setItem('toetsweek-planner', JSON.stringify({ version: 2, from, to, entries: nextEntries, plannerName, periods: nextPeriods, activePeriodId, subjectColors: colors, subjects: availableSubjects, selectedDate: nextEntry.date, viewMode, weekOffset, selectedFilters: nextSelectedFilters, darkMode: modeChoice, colorTheme, onboardingComplete }))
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
  const exportPlan = () => { const blob = new Blob([JSON.stringify({ from, to, entries, plannerName, subjectColors: colors, subjects: availableSubjects }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'mijn-toetsweek-planning.json'; link.click(); URL.revokeObjectURL(url) }
  const importPlan = (file?: File) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const data = JSON.parse(String(reader.result)); setFrom(data.from); setTo(data.to); setEntries(data.entries || []); setPlannerName(data.plannerName || 'Mijn toetsweek'); setSavedColors(assignColors(data.subjects || defaultSubjects, data.subjectColors || colors)); setAvailableSubjects(data.subjects || defaultSubjects); setSelectedDate(data.from) } catch { alert(t('Dit bestand kon niet worden gelezen.')) } }; reader.readAsText(file) }
  const changeDate = (direction: number) => {
    const nextDate = new Date(`${selectedDate || from}T12:00:00`)
    nextDate.setDate(nextDate.getDate() + direction)
    setSelectedDate(iso(nextDate))
  }
  const handlePlannerKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return
    event.preventDefault()
    if (viewMode === 'week') shiftWeek(event.key === 'ArrowLeft' ? -1 : 1)
    else changeDate(event.key === 'ArrowLeft' ? -1 : 1)
  }


  if (storageError) {
    return <main className="planner-shell loading-screen">
      <div className="loading-card" role="alert">
        <strong>{t('Je opgeslagen planning is niet overschreven.')}</strong>
        <p>{t('Controleer de browseropslag en probeer het opnieuw.')}</p>
        <button onClick={()=>window.location.reload()}>{t('Opnieuw proberen')}</button>
      </div>
    </main>
  }
  if (!isHydrated) {
    return <main className="planner-shell loading-screen" aria-live="polite" aria-busy="true">
      <TabIcon theme="ocean"/><div className="loading-card">
        <div className="loading-spinner" aria-hidden="true" />
        <strong>{t('Planning laden')}</strong>
        <span>{t('Even je opgeslagen planning ophalen...')}</span>
      </div>
    </main>
  }

  const languageValue = { language, change: changeLanguage, replay }
  if (showOnboarding || !onboardingComplete) {
    return <LanguageContext.Provider value={languageValue}>
      <SubjectContext.Provider value={assignColors(onboardingSubjects, colors)}>
        <Onboarding step={onboardingStep} setStep={setOnboardingStep}
          subjects={onboardingSubjects} setSubjects={setOnboardingSubjects}
          theme={onboardingTheme} setTheme={setOnboardingTheme}
          darkMode={onboardingChoice ?? systemDark} setDarkMode={setOnboardingDarkMode}
          onFinish={() => {
            setAvailableSubjects(onboardingSubjects)
            setColorTheme(onboardingTheme)
            setDarkMode(onboardingChoice)
            setOnboardingComplete(true)
            setShowOnboarding(false)
          }} />
      </SubjectContext.Provider>
    </LanguageContext.Provider>
  }
  return <LanguageContext.Provider value={languageValue}><SubjectContext.Provider value={colors}><main className={`planner-shell theme-${colorTheme}${darkMode ? ' dark-mode' : ''}`} tabIndex={-1} onKeyDown={handlePlannerKeyDown}>
    <header className="topbar"><Brand theme={colorTheme} /><div className="top-actions"><button className="ghost-button" onClick={() => setShowSettings(true)} aria-label={t('MijnToetsweek beheren')} title={t('MijnToetsweek beheren')}><Settings size={16} /></button></div></header>
    {viewMode === 'week' ? <section className="week-view"><div className="day-header"><div><h2 className="planner-title">{t('Mijn planning')}</h2><p className="week-range">{shortDate.format(toDate(weekDays[0]))} – {shortDate.format(toDate(weekDays[13]))}</p></div><div className="week-actions"><div className="stats compact-stats"><div><strong>{examCount}</strong><span>{t('toetsen')}</span></div><div><strong>{taskCount}</strong><span>{t('leerwerk')}</span></div></div><button className="icon-button" onClick={() => shiftWeek(-1)} aria-label={t('Vorige week')}><ChevronLeft size={18} /></button><button className="icon-button" onClick={() => shiftWeek(1)} aria-label={t('Volgende week')}><ChevronRight size={18} /></button><button className="add-button" onClick={() => openNewEntry()}><Plus size={16} /> {t('Toevoegen')}</button></div></div><SubjectFilters subjects={[...availableSubjects, 'Algemeen']} selected={selectedFilters} onChange={setSelectedFilters} /><div className="week-layout"><WeekCalendar compact={compact} days={weekDays} today={iso(new Date())} entries={entries.filter(filtered)} onSelectDate={(date) => {
        agendaScroll.current = compact ? window.scrollY : 0
        setSelectedDate(date)
        setViewMode('day')
      }} onAdd={(date) => openNewEntry(date)} onSelectEntry={setSelectedWeekEntry} onMove={moveEntry} />{selectedWeekEntry && <WeekDetails compact={compact} entry={selectedWeekEntry}
        onEdit={() => {
          setEditing(selectedWeekEntry)
          setSelectedDate(selectedWeekEntry.date)
          if (compact) setSelectedWeekEntry(null)
          setModal(true)
        }}
        onClose={() => setSelectedWeekEntry(null)}
      />}</div></section> : <DayWorkspace entries={entries} selectedDate={selectedDate} setSelectedDate={setSelectedDate}
      back={() => setViewMode('week')} changeDate={changeDate} openNewEntry={openNewEntry}
      onEdit={(entry) => { setEditing(entry); setModal(true) }} onToggleComplete={toggleEntryComplete} onMove={moveEntry} />}
    {showSettings && <SettingsModal onColor={(name, color) => setSavedColors({ ...colors, [name]: color })} subjects={availableSubjects} newSubject={newSubject} setNewSubject={setNewSubject} setSubjects={(next) => { setSavedColors(assignColors(next, colors)); setAvailableSubjects(next) }} onExport={exportPlan} onImport={() => fileRef.current?.click()} darkMode={darkMode} setDarkMode={setDarkMode} colorTheme={colorTheme} setColorTheme={setColorTheme} onClose={() => setShowSettings(false)} />}<input ref={fileRef} type="file" accept="application/json" hidden onChange={(event) => importPlan(event.target.files?.[0])} />
    {modal && <EntryModal compact={compact} subjects={availableSubjects} entry={editing} date={selectedDate} defaultType={selectedFilters.length === 1 && selectedFilters[0] === 'Algemeen' ? 'notitie' : 'leren'} onSave={saveEntry} onDelete={editing ? () => removeEntry(editing.id) : undefined} onClose={() => { setModal(false); setEditing(null) }} />}
    <PlannerCredit />
  </main></SubjectContext.Provider></LanguageContext.Provider>
}

function DayWorkspace({entries,selectedDate,setSelectedDate,back,changeDate,openNewEntry,onEdit,onToggleComplete,onMove}: {
  entries: Entry[]
  selectedDate: string
  setSelectedDate: (date:string) => void
  back: () => void
  changeDate: (direction:number) => void
  openNewEntry: () => void
  onEdit: (entry:Entry) => void
  onToggleComplete: (id:string) => void
  onMove: (entryId:string, date:string, targetId?:string) => void
}) {
  const {t, weekday, shortDate, longDate} = useLanguage()
  const eventDays = Array.from(new Set(entries.map((entry) => entry.date).filter((date): date is string => Boolean(date) && date >= iso(new Date())))).sort((a, b) => a.localeCompare(b))
  const dayList = eventDays
  const dayEntries = (date: string) => entries.filter((entry) => entry.date === date).sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.start.localeCompare(b.start))
  const dates = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = dates.current
    const active = list?.querySelector<HTMLElement>('.day-row.active')
    if (!list || !active || list.scrollWidth <= list.clientWidth) return
    const offset = active.getBoundingClientRect().left - list.getBoundingClientRect().left
    list.scrollLeft += offset + (active.offsetWidth - list.clientWidth) / 2
  }, [selectedDate])
  return <div className="workspace"><aside className="sidebar">
      <div className="sidebar-heading">
        <h2 className="planner-title">{t('Mijn planning')}</h2>
        <button className="week-link" onClick={back} aria-label={t('Terug naar weekoverzicht')} title={t('Terug naar weekoverzicht')}>
          <ChevronLeft size={15} />{t('Terug')}
        </button>
        <span className="count-pill">{eventDays.length}</span></div><div className="day-list" ref={dates}>{dayList.map((date) => { const count = dayEntries(date).length; const hasExam = entries.some((entry) => entry.date === date && entry.type === 'toets'); return <button className={`day-row ${selectedDate === date ? 'active' : ''}`} key={date} onClick={() => setSelectedDate(date)}><span className="day-number">{toDate(date).getDate()}</span><span className="day-copy"><strong>{weekday.format(toDate(date))}</strong><small>{shortDate.format(toDate(date))}{hasExam && <b>{t('Toets')}</b>}</small></span><span className="day-count">{count || ''}</span></button> })}</div></aside><section className="day-view"><div className="day-header"><div>{selectedDate === iso(new Date()) && <p className="eyebrow">{t('Vandaag')}</p>}<h2>{longDate.format(toDate(selectedDate))}</h2></div><div className="day-nav"><button onClick={(event) => { event.stopPropagation(); changeDate(-1) }} aria-label={t('Vorige dag')}><ChevronLeft size={18} /></button><button onClick={(event) => { event.stopPropagation(); changeDate(1) }} aria-label={t('Volgende dag')}><ChevronRight size={18} /></button><button className="add-button" onClick={() => openNewEntry()}><Plus size={16} /> {t('Toevoegen')}</button></div></div><DayEntries entries={dayEntries(selectedDate)} onEdit={onEdit} onToggleComplete={onToggleComplete} onMove={onMove} /></section></div>
}

function DayEntries({ entries, onEdit, onToggleComplete, onMove }: { entries: Entry[]; onEdit: (entry: Entry) => void; onToggleComplete: (id: string) => void; onMove: (entryId: string, date: string, targetId?: string) => void }) { const { t } = useLanguage(); const orderedEntries = [...entries].sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.start.localeCompare(b.start)); const drag = usePlannerDrag(onMove); return <div className="entry-list" data-drop-date={entries[0]?.date} {...drag}>{orderedEntries.length ? orderedEntries.map((entry) => <EntryCard key={entry.id} entry={entry} onEdit={() => onEdit(entry)} onToggleComplete={onToggleComplete} onMove={onMove} />) : <div className="empty-state"><strong>{t('Nog niets gepland')}</strong><span>{t('Voeg een toets, leerwerk of algemene notitie toe.')}</span></div>}</div> }
function EntryCard({ entry, onEdit, onToggleComplete, onMove }: { entry: Entry; onEdit: () => void; onToggleComplete?: (id: string) => void; onMove?: (entryId: string, date: string, targetId?: string) => void }) { const { t } = useLanguage(); const colors = useContext(SubjectContext); return <button style={subjectStyle(colors, entry.subject)} className={`entry-card type-${entry.type}${entry.completed ? ' completed' : ''}`} draggable data-entry-id={entry.id} onClick={onEdit}>{onToggleComplete && <input className="entry-check" type="checkbox" checked={Boolean(entry.completed)} aria-label={`${entry.title} ${t('afgerond')}`} onChange={() => onToggleComplete(entry.id)} onClick={(event) => event.stopPropagation()} /> }<div className="entry-content">{entry.type === 'toets' ? <><div className="entry-meta"><span className="type-label">{entry.date === iso(new Date()) ? t('VANDAAG') : t('TOETS')}</span><span className="subject-label toets-subject"><SubjectDot name={entry.subject} />{subjectName(entry.subject,t)}</span></div><h3 className="toets-title">{entry.title}</h3></> : <><div className="entry-meta"><span className="type-label">{entry.type === 'leren' ? t('LEERWERK') : t('ALGEMEEN')}</span><span className="subject-label"><SubjectDot name={entry.subject} />{subjectName(entry.subject,t)}</span></div><h3>{entry.title}</h3></>}{entry.type === 'leren' && <div className="entry-time"><span className="estimated-label">{t('Geschatte tijd:')}</span><span className="estimated-value">{entry.estimatedTime && entry.estimatedTime.trim() ? entry.estimatedTime.trim() : t('Niet opgegeven')}</span></div>}{entry.details && <p>{entry.details}</p>}</div><ChevronRight className="entry-chevron" size={18} /></button> }
function EntryDetails({ entry, onEdit, onClose }: { entry: Entry; onEdit: () => void; onClose: () => void }) { const { t, longDate } = useLanguage(); return <aside className={`week-detail-panel type-${entry.type}`}><div className="week-detail-head"><div><p className="eyebrow">{entry.date === iso(new Date()) ? t('Vandaag') : entry.type === 'toets' ? t('Toets') : entry.type === 'leren' ? t('Leerwerk') : t('Notitie')}</p><h3>{entry.title}</h3></div><button className="icon-button" onClick={onClose} aria-label={t('Details sluiten')}><X size={15} /></button></div><dl className="week-detail-list"><div><dt>{t('Datum')}</dt><dd>{longDate.format(toDate(entry.date))}</dd></div><div><dt>{t('Geschatte tijd')}</dt><dd>{entry.estimatedTime?.trim() || t('Niet opgegeven')}</dd></div>{entry.type !== 'notitie' && <div><dt>{t('Vak')}</dt><dd>{subjectName(entry.subject,t)}</dd></div>}</dl>{entry.details && <div className="week-detail-notes"><span>Details</span><p>{entry.details}</p></div>}<button className="primary-button week-detail-edit" onClick={onEdit}><Pencil size={14} /> {t('Bewerken')}</button></aside> }

// Keep the tour inline, but open real calendar details in a sheet on small screens.
function WeekDetails({ compact, ...props }: { compact: boolean; entry: Entry; onEdit: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const sheet = dialog.current
    if (!sheet) return
    sheet.showModal()
    return () => sheet.close()
  }, [compact])

  if (!compact) return <EntryDetails {...props} />
  return <dialog ref={dialog} className="detail-sheet" aria-label={props.entry.title}
    onCancel={props.onClose} onKeyDown={event => event.stopPropagation()}
    onClick={event => { if (event.target === event.currentTarget) props.onClose() }}>
    <EntryDetails {...props} />
  </dialog>
}

function WeekCalendar({ compact = false, days, today, entries, onSelectDate, onAdd, onSelectEntry, onMove }: { compact?: boolean; days: string[]; today: string; entries: Entry[]; onSelectDate: (date: string) => void; onAdd: (date: string) => void; onSelectEntry: (entry: Entry) => void; onMove: (entryId: string, date: string, targetId?: string) => void }) {
  const { t, weekday, shortDate, longDate } = useLanguage()
  const colors = useContext(SubjectContext)
  const drag = usePlannerDrag(onMove)
  return <div className="calendar-grid" {...drag}>{days.map((date) => {
    const items = entries.filter((entry) => entry.date === date)
    const exams = items.filter((entry) => entry.type === 'toets')
    const learning = items.filter((entry) => entry.type === 'leren')
    const general = items.filter((entry) => entry.type === 'notitie')
    const renderItems = (group: Entry[], isExams: boolean = false) => group.map((entry) =>
      <button style={subjectStyle(colors, entry.subject)} className={`calendar-item type-${entry.type}`} key={entry.id} draggable data-entry-id={entry.id} onClick={(event) => { event.stopPropagation(); onSelectEntry(entry) }}>
        <span>{isExams && <SubjectDot name={entry.subject} />}{isExams ? subjectName(entry.subject,t) : entry.title}</span>
        {(!isExams || entry.title?.trim()) && <small>{!isExams && <SubjectDot name={entry.subject} />}{isExams ? entry.title : subjectName(entry.subject,t)}</small>}
      </button>)
    const day = toDate(date)
    const number = <strong className={date === today ? 'today-number' : 'calendar-number'}>{day.getDate()}</strong>
    return <div className={`calendar-day${date === today ? ' today' : ''}`} key={date} data-drop-date={date} onClick={() => onSelectDate(date)}>
      <div className="calendar-day-head">
        {compact ? <button className="agenda-date" aria-label={longDate.format(day)}>
          {number}
          <span>{shortDate.formatToParts(day).find(part => part.type === 'month')?.value}</span>
          {weekday.format(day)}
          {date === today && <b>{t('Vandaag')}</b>}
        </button> : <>{number}<span>{weekday.format(day)}</span></>}
        <button className="calendar-add" onClick={(event) => { event.stopPropagation(); onAdd(date) }} aria-label={`${t('Item toevoegen op')} ${date}`}><Plus size={14} /></button>
      </div>
      <div className="calendar-items">{items.length ? <>{exams.length > 0 && <div className="calendar-group calendar-group-exams"><span className="calendar-group-label">{t('Toetsen')}</span>{renderItems(exams, true)}</div>}
        {learning.length > 0 && <div className="calendar-group calendar-group-learning"><span className="calendar-group-label">{t('Leerwerk')}</span>{renderItems(learning)}</div>}
        {general.length > 0 && <div className="calendar-group calendar-group-general"><span className="calendar-group-label">{t('Algemeen')}</span>{renderItems(general)}</div>}</> : <span className="calendar-empty">—</span>}</div>
    </div>
  })}</div>
}

function SettingsModal({ onColor, subjects, newSubject, setNewSubject, setSubjects, onExport, onImport, darkMode, setDarkMode, colorTheme, setColorTheme, onClose }: { onColor: (name: string, color: string) => void; subjects: string[]; newSubject: string; setNewSubject: (value: string) => void; setSubjects: (value: string[]) => void; onExport: () => void; onImport: () => void; darkMode: boolean; setDarkMode: (value: boolean) => void; colorTheme: string; setColorTheme: (value: string) => void; onClose: () => void }) { const { t, replay } = useLanguage(); const colors = useContext(SubjectContext); const add = () => { const value = newSubject.trim(); if (!value || subjects.includes(value)) return; setSubjects([...subjects, value]); setNewSubject('') }; return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal"><div className="modal-head"><div><h2>{t('MijnToetsweek beheren')}</h2></div><button className="icon-button" onClick={onClose} aria-label={t('Sluiten')}><X size={18} /></button></div><div className="language-options"><LanguageSwitch /><button type="button" onClick={replay}>{t('Introductie opnieuw bekijken')}</button></div><div className="settings-section"><p className="eyebrow">{t('Vakken beheren')}</p><div className="subject-list">{subjects.map((subject) => <div className="subject-manage-row" key={subject}><label className="subject-color-label"><input type="color" aria-label={`${t('Kleur voor')} ${subjectName(subject,t)}`} value={colors[subject]} onChange={(event) => onColor(subject, event.target.value)} />{subjectName(subject,t)}</label><button onClick={() => setSubjects(subjects.filter((item) => item !== subject))} aria-label={`${subjectName(subject,t)} ${t('verwijderen')}`}><Trash2 size={13} /></button></div>)}</div><div className="subject-add"><input value={newSubject} onChange={(event) => setNewSubject(event.target.value)} placeholder={t('Nieuw vak')} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add() } }} /><button onClick={add} aria-label={t('Vak toevoegen')}><Plus size={15} /></button></div></div><div className="settings-section theme-setting"><p className="eyebrow">{t('Weergave')}</p><ModePicker darkMode={darkMode} onChange={setDarkMode}/></div><div className="settings-section theme-setting"><p className="eyebrow">{t('Kleurthema')}</p><div className="theme-grid">{colorThemes.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={colorTheme === id} className={`theme-swatch theme-${id}${colorTheme === id ? ' selected' : ''}`} onClick={() => setColorTheme(id)}><span className="theme-swatch-dot" aria-hidden="true"><Icon size={15} strokeWidth={2.2} /></span><span>{label}</span></button>)}</div></div><div className="settings-actions"><button className="ghost-button" onClick={onImport}><FileUp size={16} /> {t('Importeren')}</button><button className="ghost-button" onClick={onExport}><Download size={16} /> {t('Exporteren')}</button></div></section></div> }
function PeriodModal({ name, from, to, onClose, onCreate }: { name: string; from: string; to: string; onClose: () => void; onCreate: (name: string, from: string, to: string) => void }) { const { t } = useLanguage(); const [form, setForm] = useState({ name, from, to }); return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><form className="modal" onSubmit={(event) => { event.preventDefault(); if (form.name.trim() && form.from && form.to) onCreate(form.name.trim(), form.from, form.to) }}><div className="modal-head"><div><p className="eyebrow">{t('Nieuwe toetsweek')}</p><h2>{t('Toetsweek toevoegen')}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label={t('Sluiten')}><X size={18} /></button></div><div className="form-grid"><label className="full">{t('Naam')}<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={t('Bijv. Toetsweek december')} /></label><label>{t('Van')}<input type="date" value={form.from} onChange={(event) => setForm({ ...form, from: event.target.value })} /></label><label>{t('Tot')}<input type="date" min={form.from} value={form.to} onChange={(event) => setForm({ ...form, to: event.target.value })} /></label></div><div className="modal-actions"><button type="button" className="ghost-button" onClick={onClose}>{t('Annuleren')}</button><button className="add-button" type="submit" disabled={!form.name.trim()}><Plus size={16} /> {t('Toevoegen')}</button></div></form></div> }
function EntryModal({ compact, subjects, entry, date, defaultType, onSave, onDelete, onClose }: { compact: boolean; subjects: string[]; entry: Entry | null; date: string; defaultType: EntryType; onSave: (entry: Omit<Entry, 'id'> & { id?: string }) => void; onDelete?: () => void; onClose: () => void }) { const { t } = useLanguage(); const [form, setForm] = useState({ date: entry?.date || date, start: entry?.start || '16:00', end: entry?.end || '17:00', title: entry?.title || '', subject: entry?.subject || (defaultType === 'notitie' ? 'Algemeen' : ''), type: entry?.type || defaultType, details: entry?.details || '', estimatedTime: entry?.estimatedTime || '' }); return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><form className="modal" onSubmit={(event) => { event.preventDefault(); if (form.title.trim() && (form.type === 'notitie' || form.subject.trim())) onSave({ ...form, title: form.title.trim(), id: entry?.id }) }}><div className="modal-head"><div><h2>{entry ? t('Planning aanpassen') : t('Aan je planning toevoegen')}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label={t('Sluiten')}><X size={18} /></button></div><div className="form-grid"><label>{t('Datum')}<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>{form.type === 'leren' && <label htmlFor="estimated-time">{t('Geschatte tijd')}<input id="estimated-time" type="text" value={form.estimatedTime} onChange={(event) => setForm({ ...form, estimatedTime: event.target.value })} placeholder={t('Bijv. 45 minuten')} /></label>}<label>{t('Soort')}<select value={form.type} onChange={(event) => { const type = event.target.value as EntryType; setForm({ ...form, type, subject: type === 'notitie' ? 'Algemeen' : form.subject === 'Algemeen' ? '' : form.subject }) }}><option value="leren">{t('Leerwerk')}</option><option value="toets">{t('Toets')}</option><option value="notitie">{t('Algemeen')}</option></select></label>{form.type !== 'notitie' && <label>{t('Vak')}<div className="subject-select">{form.subject && <SubjectDot name={form.subject} />}<select value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })}><option value="">{t('Selecteer vak')}</option>{subjects.map((subject) => <option key={subject} value={subject}>{subjectName(subject,t)}</option>)}</select></div></label>}<label className="full">{t('Titel')}<input autoFocus={!compact} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder={t('Wat wil je plannen?')} /></label><label className="full">Details<textarea value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} placeholder={t('Optioneel')} /></label></div><div className={onDelete ? "modal-actions" : "modal-actions modal-right"}>{onDelete && <button type="button" className="delete-button" onClick={onDelete}><Trash2 size={15} /> {t('Verwijderen')}</button>}<button className="add-button" type="submit">{t('Opslaan')}</button></div></form></div> }


function SubjectFilters({subjects, selected, onChange}: {
  subjects: string[]
  selected: string[]
  onChange: (subjects: string[]) => void
}) {
  const {t} = useLanguage()
  return <div className="filter-row">
    <span>{t('Vakken:')}</span>
    <button type="button" aria-pressed={!selected.length} className={!selected.length ? 'filter-active' : ''} onClick={() => onChange([])}>
      {t('Alles')}
    </button>
    {subjects.map(subject => {
      const active = selected.includes(subject)
      return <button type="button" key={subject} aria-pressed={active} className={active ? 'filter-active' : ''}
        onClick={() => onChange(active ? selected.filter(name => name !== subject) : [...selected, subject])}>
        <SubjectDot name={subject} />{subjectName(subject,t)}
      </button>
    })}
  </div>
}
function PlannerPreview({ subjects }: {subjects:string[]}) {
  const compact = useCompactPlanner()
  const [filters, setFilters] = useState<string[]>([])
  const { t, shortDate } = useLanguage()
  const date = new Date()
  const days = [0,1,2].map(offset => {
    const day = new Date(date)
    day.setDate(date.getDate()+offset)
    return iso(day)
  })
  const sample = subjects.length ? subjects : defaultSubjects
  const examples = [
    [0, 0, 'toets', 'Hoofdstuk 4'],
    [0, 1, 'leren', 'Samenvatting'],
    [1, 0, 'leren', 'Woordjes oefenen'],
    [1, 2, 'leren', 'Oefenopgaven'],
    [2, 1, 'toets', 'Hoofdstuk 5'],
  ] as const
  const entries: Entry[] = examples.map(([day, index, type, title], i) => ({
    id: String(i), date:days[day], start:'', end:'', title:t(title),
    subject:sample[index % sample.length], type
  }))
  const noop = () => {}
  return <section className="setup-preview" aria-label={t('Voorbeeld')}>
    <div className="sample-head">
      <div>
        <h2 className="planner-title">{t('Mijn planning')}</h2>
        <p>{shortDate.format(date)} – <span className="wide-end">{shortDate.format(toDate(days[2]))}</span><span className="narrow-end">{shortDate.format(toDate(days[1]))}</span></p>
      </div>
    </div>
    <SubjectFilters subjects={sample.slice(0,3)} selected={filters} onChange={setFilters} />
    <div inert><WeekCalendar compact={compact} days={days} today={days[0]}
      entries={entries.filter(entry => !filters.length || filters.includes(entry.subject))}
      onAdd={noop} onMove={noop} onSelectDate={noop} onSelectEntry={noop} /></div>
  </section>
}
function Onboarding({step,setStep,subjects,setSubjects,theme,setTheme,darkMode,setDarkMode,onFinish}: {
  step:number; setStep:(step:number)=>void; subjects:string[]; setSubjects:(subjects:string[])=>void
  theme:string; setTheme:(theme:string)=>void; darkMode:boolean; setDarkMode:(dark:boolean)=>void; onFinish:()=>void
}) {
  const {t} = useLanguage()
  const [draft,setDraft] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({preventScroll:true})
    window.scrollTo(0,0)
  }, [step])
  const add = () => {
    const value = draft.trim()
    if (value && ![...subjects,'Algemeen'].some(name => subjectName(name,t).toLowerCase() === value.toLowerCase() || name.toLowerCase() === value.toLowerCase())) {
      setSubjects([...subjects,value])
    }
    setDraft('')
  }
  return <main className={`planner-shell setup theme-${theme}${darkMode ? ' dark-mode' : ''}`}>
    <header className="topbar">
      <Brand theme={theme} />
      <LanguageSwitch />
    </header>
    {step === 4 ? <PlannerTour stepBack={()=>setStep(3)} finish={onFinish}/> : <div className="setup-layout" data-step={step}>
      <section className="setup-controls">
        <div className="setup-progress">
          {[1,2,3,4].map(n => <i key={n} className={step >= n ? 'filled' : ''}/>)}
          <span>{t('Stap')} {step} {t('van')} 4</span>
        </div>
        <h1 ref={heading} tabIndex={-1}>{step === 1 ? t('Welkom bij')+' MijnToetsweek' : step === 2 ? t('Welke vakken volg je?') : t('Zo ziet je planning eruit')}</h1>
        <p>{t(step === 1 ? 'Plan je toetsen en leerwerk op één plek.' : step === 2 ? 'Voeg vakken toe of verwijder ze. Je kunt dit later aanpassen.' : 'Kies een thema en probeer de donkere modus.')}</p>
        {step === 2 && <>
          <form className="setup-add" onSubmit={e=>{ e.preventDefault(); add() }}>
            <input aria-label={t('Nieuw vak')} placeholder={t('Nieuw vak')} value={draft} onChange={e=>setDraft(e.target.value)}/>
            <button type="submit" disabled={!draft.trim()} aria-label={t('Vak toevoegen')}><Plus size={19}/></button>
          </form>
          <div className="setup-subjects">{subjects.map(name=>
            <button key={name} onClick={()=>setSubjects(subjects.filter(item=>item!==name))}
              aria-label={subjectName(name,t)+' '+t('verwijderen')}>
              <SubjectDot name={name}/>{subjectName(name,t)} <X size={13}/>
            </button>)}</div>
        </>}
        {step === 3 && <>
          <div className="setup-themes" role="group" aria-label={t('Kleurthema')}>
            {colorThemes.map(([id,label,Icon]) => <button key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>
              <i className={'theme-'+id}><Icon size={16}/></i>{label}
            </button>)}
          </div>
          <ModePicker darkMode={darkMode} onChange={setDarkMode}/>
        </>}
        <div className="setup-actions">
          <button className="setup-back" onClick={()=>step===1 ? onFinish() : setStep(step-1)}>{t(step===1?'Overslaan':'Terug')}</button>
          <button className="add-button" onClick={()=>{if(step===2 && draft.trim()) add(); setStep(step+1)}}>
            {t(step===1?'Aan de slag':'Verder')}<ChevronRight size={16}/>
          </button>
        </div>
      </section>
      {step === 3 && <PlannerPreview subjects={subjects}/>}
    </div>}
    <PlannerCredit />
  </main>
}

const lessons = [
  ['Een item toevoegen', 'Kies Toevoegen, vul het vak en de titel in en kies Opslaan.'],
  ['Filteren op vak', 'Kies een vak om alleen dat vak te zien. Met Alles zie je de hele planning weer.'],
  ['Details bekijken', 'Klik op een item. Rechts verschijnen de details en de knop Bewerken.'],
  ['Dagoverzicht openen', 'Klik op een datum voor de planning van die dag. Kies Terug voor het weekoverzicht.'],
  ['Werk afvinken', 'Vink je leerwerk af in het dagoverzicht. Klik nogmaals om het vinkje weg te halen.'],
  ['Een item verplaatsen', 'Sleep een kaart naar een andere dag en laat los om je planning aan te passen.'],
] as const

function PlannerTour({stepBack, finish}: {stepBack:()=>void; finish:()=>void}) {
  const {t, language} = useLanguage()
  const compact = useCompactPlanner()
  const [lesson, setLesson] = useState(0)
  const [tick, setTick] = useState(0)
  const [playing, setPlaying] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const duration = lesson === 0 ? 123 : lesson === 3 ? 90 : 64
  function select(index:number) {
    setLesson(index)
    setTick(0)
    setPlaying(true)
  }
  useEffect(() => {
    heading.current?.focus({preventScroll:true})
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true)
  }, [])
  useEffect(() => {
    if (!playing) return
    if (tick >= duration) {
      if (lesson < lessons.length - 1) select(lesson + 1)
      else setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setTick(tick+1),100)
    return () => window.clearTimeout(timer)
  }, [playing, tick, lesson])

  const days = [0,1,2].map(offset => {
    const day = new Date()
    day.setDate(day.getDate()+offset)
    return iso(day)
  })
  const sample: Entry[] = [
    {id:'exam',subject:'Wiskunde',title:t('Hoofdstuk 4'),type:'toets',date:days[0],start:'',end:''},
    {id:'study',subject:'Engels',title:t('Woordjes oefenen'),type:'leren',date:days[0],start:'',end:'',estimatedTime:'20 min'},
    {id:'notes',subject:'Wiskunde',title:t('Oefenopgaven'),type:'leren',date:days[1],start:'',end:''},
    {id:'history',subject:'Engels',title:t('Hoofdstuk 5'),type:'toets',date:days[2],start:'',end:''}
  ]
  const shortcut = lesson===0 && tick>=54
  const hoverDay = shortcut && tick>=62 && tick<80
  const adding = lesson===0 && ((tick>=14 && tick<45) || (tick>=80 && tick<110))
  const demoTitle = shortcut ? t('Hoofdstuk 5') : sample[0].title
  if (shortcut && tick>=110) sample.push({...sample[0], id:'extra', date:days[1], title:demoTitle})
  const addTarget = adding
    ? (tick < (shortcut ? 98 : 32) ? '.demo-title' : '.demo-save')
    : hoverDay ? '.calendar-day:nth-child(2) .calendar-add'
    : shortcut ? '.calendar-day:nth-child(2) .calendar-day-head' : '.demo-add'
  const filtered = lesson===1 && tick>=15 && tick<46
  const details = lesson===2 && tick>=16
  const dayView = (lesson===3 && tick>=16 && tick<75) || lesson===4
  if (lesson===4) sample[1].completed = tick>=18 && tick<47
  const moving = lesson===5
  const dragging = moving && tick>=16 && tick<37
  const moved = moving && tick>=37
  if (moved) sample[0].date = days[1]
  const dragProgress = dragging ? (tick-16)/20 : 0
  const visible = sample.filter(item => !(lesson===0 && tick<45 && item.id==='exam') && (!filtered || item.subject==='Wiskunde'))
  const target = [
    addTarget,
    filtered && tick>32 ? '.filter-row button:first-of-type' : '.filter-row button:nth-of-type(2)',
    '.calendar-item.type-toets',
    dayView ? '.week-link' : '.calendar-day-head',
    '.entry-card.type-leren .entry-check',
    '.calendar-item.type-toets',
  ][lesson]
  const clickAt = [[13,44,79,109],[14,45],[15],[15,74],[17,46],[15,36]][lesson]
  const clicking = clickAt.some(n => tick>=n-2 && tick<=n)
  const hidePointer = (lesson===3 && dayView && tick<61) || (lesson===4 && tick>=49) || moved || tick<3 || (lesson===0 && ((tick>=45 && tick<54) || tick>=110)) || (lesson===1 && tick>=46) || details || (lesson===3 && tick>=75)
  useEffect(() => {
    const root = stage.current
    if (!root) return
    function position() {
      const first = root?.querySelector('.calendar-day')?.getBoundingClientRect()
      const second = root?.querySelector('.calendar-day:nth-child(2)')?.getBoundingClientRect()
      const distance = first && second ? second.left-first.left : 0
      root?.style.setProperty('--drag-distance', distance+'px')
      root?.style.setProperty('--drag-down', (first && second ? second.top-first.top : 0)+'px')
      const button = root?.querySelector(target)?.getBoundingClientRect()
      const box = root?.getBoundingClientRect()
      if (!button || !box) return
      root?.style.setProperty('--pointer-x', (button.left-box.left+button.width*.55)+'px')
      root?.style.setProperty('--pointer-y', (button.top-box.top+button.height*.6)+'px')
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(root)
    return () => observer.disconnect()
  },[target,language,lesson,dayView,adding,moved])
  const noop = () => {}
  return <section className="setup-layout tour" data-step="4">
    <div className="setup-controls">
      <div className="setup-progress">{[1,2,3,4].map(n=><i key={n} className="filled"/>)}<span>{t('Stap')} 4 {t('van')} 4</span></div>
      <h1 ref={heading} tabIndex={-1}>{t('Zo gebruik je MijnToetsweek')}</h1>
      <div className="lesson-list">
        {lessons.map(([label],i)=><button key={label} aria-pressed={i===lesson} onClick={()=>select(i)}>
          <span>{i+1}</span>{t(label)}
        </button>)}
      </div>
    </div>
    <div className="setup-preview tour-player">
      <div className="tour-stage" inert ref={stage} data-dragging={dragging} data-hover-day={hoverDay}
        style={{ '--drag-progress':dragProgress } as CSSProperties}>
        {dayView ? <DayWorkspace entries={sample} selectedDate={days[0]} setSelectedDate={noop}
          back={noop} changeDate={noop} openNewEntry={noop} onEdit={noop} onToggleComplete={noop} onMove={noop} /> : <>
          <div className="sample-head"><h2 className="planner-title">{t('Mijn planning')}</h2>
            <button className="add-button demo-add"><Plus size={14}/>{t('Toevoegen')}</button>
          </div>
          <SubjectFilters subjects={['Wiskunde','Engels']} selected={filtered?['Wiskunde']:[]} onChange={noop}/>
          <div className="week-layout">
            <WeekCalendar compact={compact} days={days} today={days[0]} entries={visible} onSelectEntry={noop} onMove={noop} onAdd={noop} onSelectDate={noop}/>
            {details && <EntryDetails entry={sample[0]} onEdit={noop} onClose={noop}/>}
          </div>
          {adding && <div className="demo-form">
            <h2>{t('Aan je planning toevoegen')}</h2>
            <label>{t('Datum')}<input type="date" value={days[shortcut ? 1 : 0]} readOnly/></label>
            <label>{t('Soort')}<input value={t('Toets')} readOnly/></label>
            <label>{t('Vak')}<input value={tick>(shortcut ? 83 : 18) ? t('Wiskunde') : ''} readOnly/></label>
            <label className="demo-title">{t('Titel')}<input value={demoTitle.slice(0,Math.max(0,tick-(shortcut ? 86 : 21)))} readOnly/></label>
            <button className="add-button demo-save">{t('Opslaan')}</button>
          </div>}
        </>}
        <MousePointer2 aria-hidden className={'tour-pointer'+(clicking?' clicking':'')} style={{opacity:hidePointer?0:1}} size={25}/>
      </div>
      <div className="tour-playback">
        <button aria-label={t(playing?'Pauzeren':'Afspelen')} onClick={()=>tick>=duration ? select(0) : setPlaying(!playing)}>
          {playing?<Pause size={17}/>:<Play size={17}/>}
        </button>
        <progress value={tick} max={duration} aria-label={t(lessons[lesson][0])}/>
        <button aria-label={t('Opnieuw afspelen')} onClick={()=>select(lesson)}><RotateCcw size={17}/></button>
      </div>
      <p className="lesson-caption">{t(compact && shortcut
        ? 'Tik op de plus bij een dag om meteen voor die datum te plannen.'
        : compact && lesson === 2 ? 'Tik op een item om de details te bekijken of het te bewerken.'
        : compact && moving ? 'Sleep een kaart naar een andere dag of wijzig de datum via Bewerken.'
        : shortcut ? 'Beweeg je muis over een dag en klik op de plus om meteen voor die datum te plannen.' : lessons[lesson][1])}</p>
    </div>
    <div className="setup-actions">
      <button className="setup-back" onClick={stepBack}>{t('Terug')}</button>
      <button className="add-button" onClick={finish}>{t('Mijn planning openen')}<ChevronRight size={16}/></button>
    </div>
  </section>
}
