import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import {
  ArrowRight, BookOpen, Bookmark, ChartNoAxesColumn, ChevronLeft, ChevronRight,
  CircleCheck, CirclePlay, ClipboardList, Clock3, FlaskConical, Layers, ListVideo, Moon,
  Puzzle, Sun, UserRound, Zap,
} from 'lucide-react'
import { Syllabus } from '@/components/syllabus'
import { Flashcards, Matching, Quiz } from '@/components/exercises'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Progress } from '@/components/ui/progress'
import { course } from '@/lib/material'
import { getLab } from '@/lib/labs'
import { displayTitle, durationSeconds, formatCourseTime, isDone, lessonXP, numberOf, sections, videoLink, type Lesson, type Scores } from '@/lib/course'
import { useResults } from '@/lib/use-results'
import type { Change } from '@/lib/progress.functions'

export const Route = createFileRoute('/')({
  component: Home,
  validateSearch: (params: Record<string, unknown>): {lesson?: number} => {
    const index = Number(params.lesson)
    return Number.isInteger(index) && course[index] ? {lesson: index} : {}
  },
})

const pages = [
  {label: 'Навчання', Icon: BookOpen},
  {label: 'Збережені', Icon: Bookmark},
  {label: 'Статистика', Icon: ChartNoAxesColumn},
]
const modes = [
  {label: 'Тест', Icon: ClipboardList},
  {label: 'Практика', Icon: Puzzle},
  {label: 'Картки', Icon: Layers},
  {label: 'Лаба', Icon: FlaskConical},
]

function Home() {
  const {lesson: active = 1} = Route.useSearch()
  const navigate = Route.useNavigate()
  const [page, setPage] = useState(0)
  const [dark, setDark] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const {scores, change, failed, storageFailed, sync} = useResults()
  const lesson = course[active]
  const done = course.filter(item => isDone(scores[item.id])).length
  const percent = Math.round(100 * done / course.length)
  const xp = course.reduce((sum, item) => sum + lessonXP(scores[item.id]), 0)
  const completedTime = course.reduce((sum, item) => sum + (isDone(scores[item.id]) ? durationSeconds(item.duration) : 0), 0)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    return () => document.documentElement.classList.remove('dark')
  }, [dark])

  function choose(id: number) {
    setPage(0)
    setDrawer(false)
    void navigate({search: {lesson: id}, resetScroll: false})
    const panel = document.getElementById('workspace')
    if (panel && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({block: 'start'})
  }
  const list = <Syllabus key={sections.findIndex(section => section.lessons.includes(lesson))} active={active} choose={choose} scores={scores}/>
  const themeLabel = dark ? 'Світла тема' : 'Темна тема'
  return <>
    <header className="top"><div className="frame top-inner">
      <button className="brand" onClick={() => setPage(0)} aria-label="SecLab — навчання"><img width="34" height="38" src="/favicon.svg" alt=""/>SecLab</button>
      <nav aria-label="Головне меню">
        {pages.map(({label, Icon}, index) => <button key={label} onClick={() => setPage(index)} aria-current={page === index ? 'page' : undefined}><Icon size={18}/>{label}</button>)}
      </nav>
      <div className="tools">
        <button className="points" onClick={() => setPage(2)} title="Бали за навчання"><Zap size={18} fill="currentColor"/> {xp} XP</button>
        <span className="separator"/>
        <button className="icon-button" aria-label={themeLabel} title={themeLabel} onClick={() => setDark(!dark)}>{dark ? <Sun/> : <Moon/>}</button>
      </div>
    </div></header>
    <main className="frame">
      <div className="banner">
        <img className="shield" src="/.netlify/images?url=/img/shield.jpg&w=1400&fm=webp&q=90" alt="" onError={event => {event.currentTarget.src = '/img/shield.jpg'}}/>
        <div className="banner-copy">
          <div className="headline"><h1>CompTIA Security+</h1><span>SY0-701</span></div>
          <div className="metadata"><span><UserRound/>Professor Messer <a className="book-link" href="https://online.fliphtml5.com/wplgq/qvln/#p=4" target="_blank" rel="noreferrer">Книга ↗</a></span><i/><span><CirclePlay/>121 відео</span><i/><span><Clock3/>15 год 11 хв</span></div>
          <div className="progress-info"><span>Прогрес курсу</span><span>{done} з {course.length} уроків</span></div>
          <div className="progress-row"><Progress aria-label="Прогрес курсу" value={percent}/><strong>{percent}%</strong><span className="progress-time" aria-label={`Тривалість пройдених відеоуроків: ${formatCourseTime(completedTime)}`} title="Тривалість пройдених відеоуроків"><Clock3 size={14}/>{formatCourseTime(completedTime)} відео</span></div>
        </div>
      </div>
      {failed && <div className="sync-alert" role="alert">Не вдалося синхронізувати прогрес. Не закривай вкладку. <button onClick={() => void sync()}>Повторити</button></div>}
      {storageFailed && <div className="sync-alert" role="alert">Не вдалося зберегти позначки в браузері. Перевір налаштування сховища браузера.</div>}
      <div id="workspace" hidden={page !== 0}>
        <div className="layout">
          <aside className="panel">{list}</aside>
          <Sheet open={drawer} onOpenChange={setDrawer}>
            <SheetTrigger className="list-trigger"><ListVideo size={19}/> Зміст курсу <ChevronRight size={17}/></SheetTrigger>
            <SheetContent side="left" className="mobile-lessons">
              <SheetTitle className="sr-only">Уроки курсу</SheetTitle>
              <SheetDescription className="sr-only">Знайди відео або вибери урок для практики.</SheetDescription>
              {list}
            </SheetContent>
          </Sheet>
          <LessonPanel key={active} lesson={lesson} result={scores[active]} choose={choose} update={update => change(active,update)}/>
        </div>
      </div>
      {page === 1 && <section className="panel overview">
        <h2>Збережені уроки</h2>
        {!course.some(item => scores[item.id]?.saved) && <div className="summary">
          <Bookmark size={38}/><h3>Закладок поки немає</h3><p>Натисни значок закладки біля назви уроку, щоб повернутися до нього пізніше.</p>
          <button onClick={() => setPage(0)}>До навчання <ArrowRight size={18}/></button>
        </div>}
        {course.filter(item => scores[item.id]?.saved).map(item => <div className="saved-row" key={item.id}>
          <button onClick={() => choose(item.id)}><span>{numberOf(item.id)}.</span>{displayTitle(item)} <ChevronRight size={18}/></button>
          <button className="icon-button chosen" aria-label={`Прибрати збережений урок ${item.title}`} onClick={() => change(item.id,{saved: false})}><Bookmark size={19} fill="currentColor"/></button>
        </div>)}
      </section>}
      {page === 2 && <Stats scores={scores} choose={choose} xp={xp}/>}
    </main>
  </>
}

type LessonProps = {lesson: Lesson; result: Scores[number]; choose: (id: number) => void; update: (change: Change) => void}

function LessonPanel({lesson, result, choose, update}: LessonProps) {
  const [mode, setMode] = useState(0)
  const saved = !!result?.saved
  const lab = getLab(lesson.id)
  const next = lesson.id < course.length - 1 ? () => choose(lesson.id + 1) : undefined
  const saveLabel = saved ? 'Прибрати із збережених' : 'Зберегти урок'
  return <div className="lesson-main">
    <article className="panel">
      <div className="lesson-head">
        <div className="lesson-info">
          <div className="lesson-meta"><span>Урок {numberOf(lesson.id)}</span><Clock3 size={15}/>{lesson.duration}</div>
          <h2>{displayTitle(lesson)}</h2>
        </div>
        <div className="lesson-tools">
          <a className="watch" href={videoLink(lesson)} target="_blank" rel="noreferrer" aria-label="Дивитися відео на YouTube">
            <svg width="21" height="16" viewBox="0 0 24 18" aria-hidden="true"><rect width="24" height="17" y=".5" rx="5" fill="#FF1928"/><path d="M10 5.25v7.5L16.5 9Z" fill="white"/></svg>
            <span>Дивитися відео</span>
          </a>
          <button className={`save ${saved ? 'chosen' : ''}`} onClick={() => update({saved: !saved})} title={saveLabel} aria-label={saveLabel} aria-pressed={saved}><Bookmark size={19} fill={saved ? 'currentColor' : 'none'}/></button>
        </div>
      </div>
      <div className="modes" role="group" aria-label="Режим навчання">
        {modes.map(({Icon, label}, index) => <button key={label} aria-pressed={mode === index} onClick={() => setMode(index)}><Icon size={18}/>{label}</button>)}
      </div>
      <div hidden={mode !== 0}><Quiz lesson={lesson} next={next} onFinish={best => update({best})}/></div>
      <div hidden={mode !== 1}><Matching lesson={lesson} next={next} onFinish={() => update({matched: true})}/></div>
      <div hidden={mode !== 2}><Flashcards lesson={lesson}/></div>
      <div hidden={mode !== 3} className="exercise lab">
        <div className="lab-heading"><div><span className="lab-kicker">ПРАКТИКА РУКАМИ</span><h3>Лаба до уроку</h3></div><span className="lab-xp">+20 XP</span></div>
        <p className="lab-intro">Виконуй завдання на власних або навчальних даних. Не вводь справжні паролі чи особисту інформацію.</p>
        <ol>{lab.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol>
        {lab.command && <div className="lab-command"><span>Команда для терміналу</span><code>{lab.command}</code></div>}
        <a className="lab-tool" href={lab.tool === 'cyberchef' ? 'https://gchq.github.io/CyberChef/' : 'https://app.diagrams.net/'} target="_blank" rel="noreferrer">Відкрити {lab.tool === 'cyberchef' ? 'CyberChef' : 'diagrams.net'} ↗</a>
        <label className="lab-complete"><input type="checkbox" checked={!!result?.lab} onChange={event => update({lab: event.target.checked})}/><span><strong>Виконано</strong><small>+20 XP за завершену лабу</small></span></label>
      </div>
      <div className="manual-completion">
        <button type="button" className={result?.manual ? 'manual-done' : ''} aria-pressed={!!result?.manual} onClick={() => update({manual: !result?.manual})}>
          {result?.manual ? 'Пройдено ✓' : 'Позначити як пройдено'}
        </button>
        <p>{result?.manual ? 'Натисни ще раз, щоб зняти позначку. Результати тесту, практики та лаби залишаться.' : 'Повне зарахування дає 90 XP за урок без подвійного нарахування.'}</p>
      </div>
    </article>
    <div className="pager">
      <button disabled={!lesson.id} onClick={() => choose(lesson.id - 1)}><ChevronLeft size={16}/> Попередній урок</button>
      <button disabled={!next} onClick={next}>Наступний урок <ChevronRight size={16}/></button>
    </div>
  </div>
}

function Stats({scores, choose, xp}: {scores: Scores; choose: (id: number) => void; xp: number}) {
  return <section className="panel overview">
    <h2>Статистика</h2>
    <p>Урок зараховується після тесту, практики, лаби або ручної позначки. Ти отримуєш 10 XP за кожну правильну відповідь у найкращій спробі, 20 XP за всі знайдені пари та 20 XP за виконану лабу. Ручна позначка дає 90 XP за урок без подвійного нарахування.</p>
    <strong className="earned"><Zap size={18}/> Зароблено: {xp} XP</strong>
    {sections.map((section, index) => {
      const completed = section.lessons.filter(item => isDone(scores[item.id]))
      return <details key={section.title}>
        <summary>{index + 1}. {section.title} <span>{completed.length} / {section.lessons.length}</span></summary>
        {section.lessons.map(({id}) => <button className="stats-row" key={id} onClick={() => choose(id)}>
          <span>{numberOf(id)}. {displayTitle(course[id])}</span>
          <span>{scores[id]?.best != null ? `Тест: ${scores[id]?.best}/5` : 'Тест: —'} {scores[id]?.matched && <CircleCheck size={16} className="done" aria-label="Практику завершено"/>}</span>
        </button>)}
      </details>
    })}
    <p>Прогрес прив’язаний до цього браузера. Після очищення cookie та сховища браузера доступ до результатів може бути втрачено.</p>
  </section>
}
