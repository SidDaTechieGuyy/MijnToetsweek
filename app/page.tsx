'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Download, FileUp, List, Plus, Trash2, X } from 'lucide-react'

type EntryType = 'leren' | 'toets' | 'notitie'
type Entry = { id: string; date: string; start: string; end: string; title: string; subject: string; type: EntryType; details?: string }
type DayData = { date: string; exams: string[]; examMaterial: string[]; tasks: { subject: string; text: string }[]; notes: string[] }

const subjectColors: Record<string, string> = { Engels: '#2f7f82', Geschiedenis: '#c87945', Frans: '#7d6ca8', Biologie: '#5d9272', Latijn: '#a75d6d', Nederlands: '#3d73a8', Wiskunde: '#b68c3f', Aardrijkskunde: '#6b8e96', Algemeen: '#7d8790' }
const subjects = Object.keys(subjectColors).filter((s) => s !== 'Algemeen')
const uid = () => Math.random().toString(36).slice(2, 10)
const pad = (n: number) => String(n).padStart(2, '0')
const toDate = (value: string) => new Date(`${value}T12:00:00`)
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const datesBetween = (from: string, to: string) => { const days: string[] = []; const cursor = toDate(from); const end = toDate(to); while (cursor <= end) { days.push(iso(cursor)); cursor.setDate(cursor.getDate() + 1) } return days }
const nlDate = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' })

const presetData: Record<string, { from: string; to: string; days: DayData[] }> = {
  'Toetsweek 2': { from: '2025-12-05', to: '2025-12-19', days: [
    { date: '2025-12-05', exams: [], examMaterial: [], tasks: [{ subject: 'Frans', text: 'Apprendere 1 en 2 herhalen' }], notes: [] },
    { date: '2025-12-06', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 1 samenvatten en begrippen leren' }, { subject: 'Frans', text: 'Apprendere 3 en 4 herhalen' }], notes: [] },
    { date: '2025-12-07', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 2 samenvatten en begrippen leren' }, { subject: 'Frans', text: 'Apprendere 5 en 6 herhalen' }], notes: [] },
    { date: '2025-12-08', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 3 samenvatten en begrippen leren' }, { subject: 'Frans', text: 'Apprendere 7 en 8 herhalen' }], notes: [] },
    { date: '2025-12-09', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: '1, 2 en 3 samenvatten en begrippen leren' }, { subject: 'Frans', text: '3, 4, 5 en 6 herhalen' }], notes: [] },
    { date: '2025-12-10', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: '4 en 5 samenvatten en begrippen leren' }, { subject: 'Frans', text: 'Apprendere 7, 9 en 10 herhalen' }], notes: [] },
    { date: '2025-12-11', exams: ['Engels'], examMaterial: ['Unit 2 (alles)'], tasks: [{ subject: 'Geschiedenis', text: 'H3 oefentoets en nog herhalen' }, { subject: 'Frans', text: 'Alles herhalen' }], notes: [] },
    { date: '2025-12-12', exams: ['Geschiedenis', 'Frans'], examMaterial: ['Hoofdstuk 3', 'Apprendre 1 t/m 10 Unité 2 en 3'], tasks: [], notes: [] },
    { date: '2025-12-15', exams: ['Biologie', 'Latijn'], examMaterial: ['Thema 3', 'Alle werkwoorden les 3 + 4'], tasks: [{ subject: 'Biologie', text: 'Alles herhalen' }], notes: [] },
    { date: '2025-12-16', exams: ['Nederlands'], examMaterial: ['Paragraaf 1-3-5-7-9+11 en grammatica zinsdelen'], tasks: [], notes: [] },
    { date: '2025-12-17', exams: ['Wiskunde'], examMaterial: ['Het rekenboekje'], tasks: [], notes: [] },
  ] },
  'Toetsweek 3': { from: '2026-03-08', to: '2026-03-19', days: [
    { date: '2026-03-08', exams: [], examMaterial: [], tasks: [{ subject: 'Aardrijkskunde', text: 'Paragraaf 1 samenvatten' }, { subject: 'Latijn', text: 'Grammatica en woorden uit de syllabus leren' }], notes: [] },
    { date: '2026-03-09', exams: [], examMaterial: [], tasks: [{ subject: 'Aardrijkskunde', text: 'Paragraaf 2 samenvatten' }, { subject: 'Latijn', text: 'Grammatica en woorden herhalen; vertaal Tekst 5C' }], notes: [] },
    { date: '2026-03-10', exams: [], examMaterial: [], tasks: [{ subject: 'Aardrijkskunde', text: 'Paragraaf 3 samenvatten' }, { subject: 'Latijn', text: 'Overige woorden en grammatica leren' }], notes: [] },
    { date: '2026-03-11', exams: [], examMaterial: [], tasks: [{ subject: 'Aardrijkskunde', text: 'Paragraaf 4 samenvatten' }, { subject: 'Biologie', text: 'BS1' }], notes: [] },
    { date: '2026-03-12', exams: [], examMaterial: [], tasks: [{ subject: 'Aardrijkskunde', text: 'Alles herhalen, doorlezen en oefentoets maken' }, { subject: 'Biologie', text: 'BS2' }], notes: [] },
    { date: '2026-03-16', exams: ['Engels'], examMaterial: ['Begrijpend lezen'], tasks: [{ subject: 'Nederlands', text: 'Alles herhalen en online oefentoets maken' }, { subject: 'Wiskunde', text: 'Diagnostische toets maken en samenvattingen lezen' }], notes: [] },
    { date: '2026-03-17', exams: ['Nederlands', 'Biologie'], examMaterial: ['Cursus 1, Meer Dan Lezen, paragraaf 1 t/m 3; Thema 4'], tasks: [{ subject: 'Geschiedenis', text: '4.1 t/m 4.5 samenvatten' }], notes: [] },
    { date: '2026-03-18', exams: ['Wiskunde'], examMaterial: ['Hoofdstuk 6'], tasks: [{ subject: 'Frans', text: 'Alles herhalen' }], notes: [] },
    { date: '2026-03-19', exams: ['Geschiedenis', 'Frans'], examMaterial: ['Hoofdstuk 4; Unité 3 & 4'], tasks: [{ subject: 'Frans', text: 'Alles herhalen' }], notes: [] },
  ] },
  'Toetsweek 4': { from: '2026-06-19', to: '2026-06-30', days: [
    { date: '2026-06-19', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 1' }, { subject: 'Aardrijkskunde', text: 'Paragraaf 1' }], notes: ['ASML bezoek'] },
    { date: '2026-06-20', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 2' }, { subject: 'Aardrijkskunde', text: 'Paragraaf 2' }], notes: [] },
    { date: '2026-06-21', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 3' }, { subject: 'Aardrijkskunde', text: 'Paragraaf 3' }], notes: [] },
    { date: '2026-06-22', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Paragraaf 4 en 5' }, { subject: 'Aardrijkskunde', text: 'Paragraaf 4' }, { subject: 'Biologie', text: 'BS1' }], notes: [] },
    { date: '2026-06-23', exams: [], examMaterial: [], tasks: [{ subject: 'Geschiedenis', text: 'Oefentoets en herhalen' }, { subject: 'Aardrijkskunde', text: 'Paragraaf 5' }, { subject: 'Nederlands', text: 'Opdrachten oefenen uit het boek' }], notes: ['Badminton'] },
    { date: '2026-06-24', exams: ['Geschiedenis', 'Nederlands'], examMaterial: ['Paragraaf 1, 2, 3 en 5 van H6; Cursus 1 Meer dan lezen'], tasks: [{ subject: 'Wiskunde', text: 'D-toets of GO H6' }, { subject: 'Biologie', text: 'BS2' }], notes: [] },
    { date: '2026-06-25', exams: ['Aardrijkskunde', 'Wiskunde'], examMaterial: ['Paragraaf 1 t/m 5 van H4; H6 en H8'], tasks: [{ subject: 'Wiskunde', text: 'D-toets of GO H8' }, { subject: 'Biologie', text: 'BS3' }], notes: [] },
    { date: '2026-06-26', exams: ['Frans'], examMaterial: ['H5'], tasks: [{ subject: 'Biologie', text: 'BS4' }, { subject: 'Latijn', text: 'Grammatica en woorden uit syllabus leren' }], notes: [] },
    { date: '2026-06-29', exams: ['Biologie', 'Latijn'], examMaterial: ['Thema 6; de hele syllabus'], tasks: [{ subject: 'Biologie', text: 'BS5 en BS6; herhalen en oefentoets' }], notes: [] },
    { date: '2026-06-30', exams: ['Engels'], examMaterial: ['Alle grammatica'], tasks: [{ subject: 'Engels', text: 'Grammatica herhalen' }], notes: [] },
  ] },
}

function buildEntries(preset: typeof presetData[string]): Entry[] { return preset.days.flatMap((day) => [
  ...day.exams.map((subject, index) => ({ id: uid(), date: day.date, start: `${10 + index}:00`, end: `${11 + index}:00`, title: 'Toets', subject, type: 'toets' as EntryType, details: day.examMaterial[index] || day.examMaterial[0] })),
  ...day.tasks.map((task, index) => ({ id: uid(), date: day.date, start: `${15 + index}:00`, end: `${16 + index}:00`, title: task.text, subject: task.subject, type: 'leren' as EntryType })),
  ...day.notes.map((note) => ({ id: uid(), date: day.date, start: '12:00', end: '13:00', title: note, subject: 'Algemeen', type: 'notitie' as EntryType })),
]) }

export default function Page() {
  const [preset, setPreset] = useState('Toetsweek 4')
  const [from, setFrom] = useState(presetData['Toetsweek 4'].from)
  const [to, setTo] = useState(presetData['Toetsweek 4'].to)
  const [entries, setEntries] = useState<Entry[]>(() => buildEntries(presetData['Toetsweek 4']))
  const [selectedDate, setSelectedDate] = useState(presetData['Toetsweek 4'].from)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Entry | null>(null)
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day')
  const [showPeriod, setShowPeriod] = useState(false)
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(subjects)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { const saved = localStorage.getItem('toetsweek-planner'); if (saved) { try { const data = JSON.parse(saved); setFrom(data.from); setTo(data.to); setEntries(data.entries); setPreset(data.preset || 'Mijn planning'); setSelectedDate(data.from) } catch {} } }, [])
  useEffect(() => { localStorage.setItem('toetsweek-planner', JSON.stringify({ from, to, entries, preset })) }, [from, to, entries, preset])

  const days = useMemo(() => datesBetween(from, to), [from, to])
  const visibleDays = days.length ? days : [from]
  const dayEntries = (date: string) => entries.filter((entry) => entry.date === date).sort((a, b) => a.start.localeCompare(b.start))
  const selectedEntries = viewMode === 'week' ? entries.filter((entry) => visibleDays.includes(entry.date) && (entry.subject === 'Algemeen' || selectedSubjects.includes(entry.subject))).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)) : dayEntries(selectedDate)
  const examCount = entries.filter((entry) => entry.type === 'toets' && visibleDays.includes(entry.date)).length
  const taskCount = entries.filter((entry) => entry.type === 'leren' && visibleDays.includes(entry.date)).length

  const loadPreset = (name: string) => { const data = presetData[name]; setPreset(name); setFrom(data.from); setTo(data.to); setEntries(buildEntries(data)); setSelectedDate(data.from) }
  const saveEntry = (value: Omit<Entry, 'id'> & { id?: string }) => { setEntries((current) => value.id ? current.map((entry) => entry.id === value.id ? { ...value, id: value.id } as Entry : entry) : [...current, { ...value, id: uid() } as Entry]); setModal(false); setEditing(null) }
  const removeEntry = (id: string) => { setEntries((current) => current.filter((entry) => entry.id !== id)); setModal(false); setEditing(null) }
  const exportPlan = () => { const blob = new Blob([JSON.stringify({ from, to, entries, preset }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'mijn-toetsweek-planning.json'; link.click(); URL.revokeObjectURL(url) }
  const importPlan = (file?: File) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const data = JSON.parse(String(reader.result)); setFrom(data.from); setTo(data.to); setEntries(data.entries || []); setPreset(data.preset || 'Geïmporteerd'); setSelectedDate(data.from) } catch { alert('Dit bestand kon niet worden gelezen.') } }; reader.readAsText(file) }
  const changeDate = (direction: number) => { const index = visibleDays.indexOf(selectedDate); setSelectedDate(visibleDays[Math.min(Math.max(index + direction, 0), visibleDays.length - 1)]) }

  return <main className="planner-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><CalendarDays size={18} /></div><div><strong>Toetsweek</strong><span>planner</span></div></div><div className="top-actions"><button className="ghost-button" onClick={() => setShowPeriod(true)}><Plus size={16} /> Toetsweek toevoegen</button><button className="ghost-button" onClick={() => setViewMode(viewMode === 'day' ? 'week' : 'day')}><List size={16} /> {viewMode === 'day' ? 'Weekoverzicht' : 'Dagoverzicht'}</button><button className="ghost-button" onClick={exportPlan}><Download size={16} /> Exporteren</button><button className="ghost-button" onClick={() => fileRef.current?.click()}><FileUp size={16} /> Importeren</button><input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importPlan(e.target.files?.[0])} /></div></header>
    <section className="hero"><div><p className="eyebrow">Persoonlijke planning</p><h1>Mijn <em>toetsweken.</em></h1></div><div className="stats"><div><strong>{days.length}</strong><span>dagen gepland</span></div><div><strong>{examCount}</strong><span>toetsen</span></div><div><strong>{taskCount}</strong><span>leertaken</span></div></div></section>
    {showPeriod && <section className="control-card"><div className="control-title"><div className="calendar-icon"><CalendarDays size={19} /></div><div><strong>Periode instellen</strong><span>Kies een periode of start met een opgeslagen toetsweek</span></div></div><div className="date-controls"><label>Van<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); setSelectedDate(e.target.value) }} /></label><span className="arrow">→</span><label>Tot<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label><select value={preset} onChange={(e) => loadPreset(e.target.value)}><option value="Mijn planning">Mijn planning</option>{Object.keys(presetData).map((key) => <option key={key}>{key}</option>)}</select><button type="button" className="delete-button" onClick={() => { setEntries([]); setPreset('Mijn planning'); setShowPeriod(false) }}><Trash2 size={15} /> Verwijderen</button></div></section>}
    <div className="workspace"><aside className="sidebar"><div className="sidebar-heading"><div><p className="eyebrow">Overzicht</p><h2>Jouw dagen</h2></div><span className="count-pill">{days.length}</span></div><div className="day-list">{visibleDays.map((date) => { const count = dayEntries(date).length; const hasExam = entries.some((e) => e.date === date && e.type === 'toets'); return <button className={`day-row ${selectedDate === date ? 'active' : ''}`} key={date} onClick={() => setSelectedDate(date)}><span className="day-number">{toDate(date).getDate()}</span><span className="day-copy"><strong>{nlDate.format(toDate(date)).split(' ')[0]}</strong><small>{shortDate.format(toDate(date))}{hasExam && <b>Toets</b>}</small></span><span className="day-count">{count || ''}</span></button> })}</div></aside>
      <section className="day-view"><div className="day-header"><div><p className="eyebrow">{viewMode === 'week' ? 'Weekoverzicht' : 'Dagoverzicht'}</p><h2>{viewMode === 'week' ? `${nlDate.format(toDate(from))} – ${nlDate.format(toDate(to))}` : nlDate.format(toDate(selectedDate))}</h2></div><div className="day-nav"><button className="icon-button" onClick={() => changeDate(-1)} aria-label="Vorige dag"><ChevronLeft size={18} /></button><button className="today-button" onClick={() => setSelectedDate(iso(new Date()))}>Vandaag</button><button className="icon-button" onClick={() => changeDate(1)} aria-label="Volgende dag"><ChevronRight size={18} /></button></div></div><div className="filter-row">{viewMode === 'week' ? <span>Vakken:</span> : <span>Alles voor vandaag</span>}{viewMode === 'week' && subjects.map((subject) => <button key={subject} className={selectedSubjects.includes(subject) ? 'filter-active' : ''} onClick={() => setSelectedSubjects((current) => current.includes(subject) ? current.filter((item) => item !== subject) : [...current, subject])}>{subject}</button>)}<button className="add-button" onClick={() => { setEditing(null); setModal(true) }}><Plus size={16} /> Toevoegen</button></div><div className="timeline">{selectedEntries.length ? selectedEntries.map((entry) => <EntryCard key={entry.id} entry={entry} onEdit={() => { setEditing(entry); setModal(true) }} />) : <div className="empty-state"><div className="empty-mark"><CalendarDays size={22} /></div><h3>Nog niets gepland</h3><p>Voeg een leertaak, toets of notitie toe aan deze dag.</p><button className="outline-button" onClick={() => setModal(true)}><Plus size={16} /> Eerste item toevoegen</button></div>}</div></section></div>
    {modal && <EntryModal entry={editing} date={selectedDate} onSave={saveEntry} onDelete={editing ? () => removeEntry(editing.id) : undefined} onClose={() => { setModal(false); setEditing(null) }} />}
  </main>
}

function EntryCard({ entry, onEdit }: { entry: Entry; onEdit: () => void }) { return <button className={`entry-card type-${entry.type}`} onClick={onEdit}><div className="entry-time"><strong>{entry.start}</strong><span>{entry.end}</span></div><div className="entry-line" style={{ backgroundColor: subjectColors[entry.subject] || subjectColors.Algemeen }} /><div className="entry-content"><div className="entry-meta"><span className="type-label">{entry.type === 'toets' ? 'TOETS' : entry.type === 'leren' ? 'LEERWERK' : 'NOTITIE'}</span><span className="subject-label" style={{ color: subjectColors[entry.subject] || subjectColors.Algemeen }}>{entry.subject}</span></div><h3>{entry.title}</h3>{entry.details && <p>{entry.details}</p>}</div><ChevronRight className="entry-chevron" size={18} /></button> }

function EntryModal({ entry, date, onSave, onDelete, onClose }: { entry: Entry | null; date: string; onSave: (entry: Omit<Entry, 'id'> & { id?: string }) => void; onDelete?: () => void; onClose: () => void }) { const [form, setForm] = useState({ date: entry?.date || date, start: entry?.start || '16:00', end: entry?.end || '17:00', title: entry?.title || '', subject: entry?.subject || 'Engels', type: entry?.type || 'leren' as EntryType, details: entry?.details || '' }); return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><form className="modal" onSubmit={(e) => { e.preventDefault(); if (form.title.trim()) onSave({ ...form, title: form.title.trim() as string, id: entry?.id }) }}><div className="modal-head"><div><p className="eyebrow">{entry ? 'Item bewerken' : 'Nieuw item'}</p><h2>{entry ? 'Planning aanpassen' : 'Aan je dag toevoegen'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Sluiten"><X size={18} /></button></div><div className="form-grid"><label>Datum<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label><div className="time-grid"><label>Van<input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label><label>Tot<input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label></div><label>Soort<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as EntryType })}><option value="leren">Leerwerk</option><option value="toets">Toets</option><option value="notitie">Notitie</option></select></label><label>Vak<select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}><option>Algemeen</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label><label className="full">Titel<input autoFocus value={form.title} placeholder="Bijvoorbeeld: Hoofdstuk 4 samenvatten" onChange={(e) => setForm({ ...form, title: e.target.value })} /></label><label className="full">Details <span className="optional">optioneel</span><textarea rows={3} value={form.details} placeholder="Extra uitleg, hoofdstukken of materiaal" onChange={(e) => setForm({ ...form, details: e.target.value })} /></label></div><div className="modal-actions">{onDelete && <button type="button" className="delete-button" onClick={onDelete}><Trash2 size={16} /> Verwijderen</button>}<div className="modal-right"><button type="button" className="outline-button" onClick={onClose}>Annuleren</button><button className="primary-button" type="submit">Opslaan</button></div></div></form></div> }
