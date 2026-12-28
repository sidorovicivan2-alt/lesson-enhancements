import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, CircleCheck, CirclePlay, ListFilter, Play, Search, X } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { displayTitle, isDone, numberOf, sections, type Scores } from '@/lib/course'

const filters = ['Усі уроки', 'Не пройдено', 'Пройдено']

export function Syllabus({active, choose, scores}: {active: number; choose: (id: number) => void; scores: Scores}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(0)
  const [open, setOpen] = useState(() => sections.map(section => section.lessons.some(item => item.id === active)))
  const current = useRef<HTMLButtonElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const search = query.trim().toLowerCase()
  const groups = sections.map(group => group.lessons.filter(item => {
    if (filter && isDone(scores[item.id]) !== (filter === 2)) return false
    return `${numberOf(item.id)} ${item.title} ${displayTitle(item)} ${item.uk} ${group.title} ${item.cards.map(pair => pair[0]).join(' ')}`.toLowerCase().includes(search)
  }))
  useEffect(() => {
    if (!current.current || !scroll.current) return
    const viewport = scroll.current.getBoundingClientRect()
    const row = current.current.getBoundingClientRect()
    if (row.top < viewport.top || row.bottom > viewport.bottom) {
      scroll.current.scrollTop += row.top - viewport.top - viewport.height / 3
    }
  }, [active])
  return <div className="syllabus">
    <div className="list-head">
      <div className="between">
        <h2>Зміст курсу</h2>
        <DropdownMenu>
          <DropdownMenuTrigger className={`icon-button ${filter ? 'chosen' : ''}`} aria-label="Фільтр уроків"><ListFilter size={21}/></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {filters.map((name,index) => <DropdownMenuItem key={name} onSelect={() => setFilter(index)}>{name} {index === filter && <Check className="ml-auto"/>}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <label className="search"><Search size={17}/><input type="text" value={query} onChange={event => setQuery(event.target.value)} aria-label="Пошук уроків" placeholder="Пошук уроків..."/>
        {query && <button aria-label="Очистити пошук" onClick={() => setQuery('')}><X size={16}/></button>}
      </label>
      {!!filter && <button className="filter" onClick={() => setFilter(0)}>{filters[filter]} <X size={14}/></button>}
    </div>
    <div className="lesson-scroll" ref={scroll}>
      {!groups.some(group => group.length) && <p className="empty-list">Уроків не знайдено. Зміни пошук або фільтр.</p>}
      {groups.map((lessons, index) => {
        if (!lessons.length) return null
        const expanded = open[index] || !!search || !!filter
        return <section key={index}>
          <button className="section-label" aria-expanded={expanded} disabled={!!search || !!filter} onClick={() => setOpen(open.map((value, position) => position === index ? !value : value))}>
            <span>{index + 1}. {sections[index].title}</span>
            {!search && !filter && <ChevronDown size={17}/>}
          </button>
          {expanded && lessons.map(item => {
            const selected = active === item.id
            const title = displayTitle(item)
            return <button key={item.id} ref={selected ? current : null} onClick={() => choose(item.id)} className="lesson-row" aria-current={selected ? 'step' : undefined} title={`${item.title} — ${item.uk}`}>
              {isDone(scores[item.id]) ? <CircleCheck className="done" aria-label="Пройдено" size={18}/> : selected ? <span className="playing"><Play size={10} fill="currentColor"/></span> : <CirclePlay size={18}/>}
              <span className="row-title">{numberOf(item.id)}. {title}</span><span className="duration">{item.duration}</span>
            </button>
          })}
        </section>
      })}
    </div>
  </div>
}
