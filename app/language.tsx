import { createContext, useContext } from 'react'

export type Language = 'nl' | 'en'
const english: Record<string, string> = {
  "MijnToetsweek beheren": "Manage MijnToetsweek",
  "Mijn planning": "My planner",
  "Je opgeslagen planning is niet overschreven.": "Your saved plan has not been overwritten.",
  "Controleer de browseropslag en probeer het opnieuw.": "Check your browser storage and try again.",
  "Opnieuw proberen": "Try again",
  "Gemaakt met": "Made with",
  "liefde": "love",
  "door": "by",
  "toetsen": "tests",
  "leerwerk": "study tasks",
  "Vorige week": "Previous week",
  "Volgende week": "Next week",
  "Toevoegen": "Add",
  "Vakken:": "Subjects:",
  "Alles": "All",
  "Terug naar weekoverzicht": "Back to week view",
"Toets": "Test",
  "Vandaag": "Today",
  "Vorige dag": "Previous day",
  "Volgende dag": "Next day",
  "Nog niets gepland": "Nothing planned yet",
  "Voeg een toets, leerwerk of algemene notitie toe.": "Add a test, study task or note.",
  "Geschatte tijd:": "Estimated time:",
  "Geschatte tijd": "Estimated time",
  "Niet opgegeven": "Not specified",
  "VANDAAG": "TODAY",
  "TOETS": "TEST",
  "LEERWERK": "STUDY",
  "ALGEMEEN": "GENERAL",
  "Leerwerk": "Study",
  "Notitie": "Note",
  "Details sluiten": "Close details",
  "Datum": "Date",
  "Vak": "Subject",
  "Bewerken": "Edit",
  "Toetsen": "Tests",
  "Algemeen": "General",
  "Sluiten": "Close",
  "Vakken beheren": "Manage subjects",
  "Nieuw vak": "New subject",
  "Vak toevoegen": "Add subject",
  "Weergave": "Appearance",
  "Licht": "Light",
  "Donker": "Dark",
  "Kleurthema": "Color theme",
  "Importeren": "Import",
  "Exporteren": "Export",
  "Nieuwe toetsweek": "New exam week",
  "Toetsweek toevoegen": "Add exam week",
  "Naam": "Name",
  "Bijv. Toetsweek december": "e.g. December exams",
  "Van": "From",
  "Tot": "To",
  "Annuleren": "Cancel",
  "Planning aanpassen": "Edit item",
  "Aan je planning toevoegen": "Add to planner",
  "Bijv. 45 minuten": "e.g. 45 minutes",
  "Soort": "Type",
  "Selecteer vak": "Select subject",
  "Titel": "Title",
  "Wat wil je plannen?": "What are you planning?",
  "Optioneel": "Optional",
  "Verwijderen": "Delete",
  "Opslaan": "Save",
  "Dit bestand kon niet worden gelezen.": "Could not read this file.",
  "Planning laden": "Loading planner",
  "Even je opgeslagen planning ophalen...": "Retrieving your saved plan…",
  "Taal": "Language",
  "Introductie opnieuw bekijken": "Replay introduction",
  "Item toevoegen op": "Add item on",
  "afgerond": "completed",
  "Kleur voor": "Color for",
  "verwijderen": "remove",
  "Engels": "English",
  "Geschiedenis": "History",
  "Frans": "French",
  "Biologie": "Biology",
  "Latijn": "Latin",
  "Nederlands": "Dutch",
  "Wiskunde": "Maths",
  "Aardrijkskunde": "Geography",
  "Aan de slag": "Get started",
  "Overslaan": "Skip",
  "Terug": "Back",
  "Verder": "Continue",
  "Welkom bij": "Welcome to",
  "Plan je toetsen en leerwerk op één plek.": "Keep your tests and study tasks together in one place.",
  "Welke vakken volg je?": "Which subjects do you study?",
  "Voeg vakken toe of verwijder ze. Je kunt dit later aanpassen.": "Add or remove subjects. You can change these later.",
  "Zo ziet je planning eruit": "This is how your planner will look",
  "Kies een thema en probeer de donkere modus.": "Choose a theme and try dark mode.",
  "Mijn planning openen": "Open my planner",
  "Voorbeeld": "Preview",
  "Hoofdstuk 5": "Chapter 5",
  "Oefenopgaven": "Practice questions",
  "Hoofdstuk 4": "Chapter 4",
  "Woordjes oefenen": "Practise vocabulary",
  "Samenvatting": "Summary",
  "Stap": "Step",
  "van": "of",
  "Zo gebruik je MijnToetsweek": "How to use MijnToetsweek",
  "Beweeg je muis over een dag en klik op de plus om meteen voor die datum te plannen.": "Hover over a day and click the plus to add an item for that date.",
  "Tik op de plus bij een dag om meteen voor die datum te plannen.": "Tap the plus beside a day to add an item for that date.",
  "Tik op een item om de details te bekijken of het te bewerken.": "Tap an item to see its details or edit it.",
  "Een item toevoegen": "Add an item",
  "Kies Toevoegen, vul het vak en de titel in en kies Opslaan.": "Select Add, enter the subject and title, then select Save.",
  "Filteren op vak": "Filter by subject",
  "Kies een vak om alleen dat vak te zien. Met Alles zie je de hele planning weer.": "Select a subject to see its items. Select All to see your full planner again.",
  "Details bekijken": "View item details",
  "Klik op een item. Rechts verschijnen de details en de knop Bewerken.": "Select an item to see its details and the Edit button on the right.",
  "Dagoverzicht openen": "Open the day view",
  "Klik op een datum voor de planning van die dag. Kies Terug voor het weekoverzicht.": "Select a date to see that day’s plan. Choose Back to return to the week.",
  "Werk afvinken": "Mark work complete",
  "Vink je leerwerk af in het dagoverzicht. Klik nogmaals om het vinkje weg te halen.": "Tick the box beside a study task in the day view. Select it again to undo.",
  "Sleep een kaart naar een andere dag of wijzig de datum via Bewerken.": "Drag a card to another day or change the date using Edit.",
  "Een item verplaatsen": "Move an item",
  "Sleep een kaart naar een andere dag en laat los om je planning aan te passen.": "Drag a card to another day and release it to reschedule.",
  "Pauzeren": "Pause",
  "Afspelen": "Play",
  "Opnieuw afspelen": "Replay clip"
}

export const LanguageContext = createContext<{
  language: Language
  change: (value: Language) => void
  replay: () => void
}>({language:'nl', change: () => {}, replay: () => {}})

export function translations(language: Language) {
  const locale = language === 'en' ? 'en-GB' : 'nl-NL'
  const t = (key: string) => language === 'en' && Object.hasOwn(english,key) ? english[key] : key
  return {
    t,
    longDate: new Intl.DateTimeFormat(locale, { weekday:'long', day:'numeric', month:'long' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday:'long' }),
    shortDate: new Intl.DateTimeFormat(locale, { day:'numeric', month:'short' }),
  }
}
const formats = { nl: translations('nl'), en: translations('en') }
export function useLanguage() {
  const context = useContext(LanguageContext)
  return {...context, ...formats[context.language]}
}

export function LanguageSwitch() {
  const {language, change, t} = useLanguage()
  return <div className="language-switch" data-language={language} role="group" aria-label={t('Taal')}>
    <button type="button" lang="nl" aria-label="Nederlands" aria-pressed={language === 'nl'} onClick={() => change('nl')}>NL</button>
    <button type="button" lang="en" aria-label="English" aria-pressed={language === 'en'} onClick={() => change('en')}>EN</button>
  </div>
}
