import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Lightbulb, RefreshCw, RotateCcw, Trophy, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Lesson } from '@/lib/course'

const permutations = [
  [0, 2, 3, 1], [1, 3, 0, 2], [2, 0, 1, 3], [3, 2, 1, 0],
  [1, 2, 3, 0], [2, 1, 0, 3], [0, 1, 3, 2], [3, 0, 2, 1],
]

function Steps({ current, total, label }: {current: number; total: number; label: string}) {
  return <div className="step-line">
    <span>{label} {current} з {total}</span>
    <span aria-hidden="true" className="steps">
      {Array.from({length: total}, (_, index) => <i key={index} className={index < current ? 'on' : ''} />)}
    </span>
  </div>
}

type ExerciseProps = {lesson: Lesson; next?: () => void}

function Summary({title, text, retry, next}: {title: string; text: string; retry: () => void; next?: () => void}) {
  return <div className="summary" role="status">
    <Trophy size={42} />
    <h3>{title}</h3><p>{text}</p>
    <div className="summary-actions">
      <Button variant="outline" onClick={retry}><RotateCcw/> Повторити</Button>
      {next && <Button onClick={next}>Наступний урок <ArrowRight/></Button>}
    </div>
  </div>
}

export function Quiz({lesson, next, onFinish}: ExerciseProps & {onFinish: (score: number) => void}) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [checked, setChecked] = useState(false)
  const [score, setScore] = useState(0)
  const [hint, setHint] = useState(false)
  const [round, setRound] = useState(0)
  const total = lesson.quiz.length
  const last = index === total - 1
  const correct = selected === 0
  const order = permutations[(lesson.id * 2 + index * 3 + round + Math.floor(index / 3)) % permutations.length]
  function advance() {
    setSelected(undefined)
    setHint(false)
    setChecked(false)
    setIndex(index + 1)
  }
  function check() {
    if (checked) return advance()
    if (selected === undefined) return
    const updated = score + Number(correct)
    setChecked(true)
    setScore(updated)
    if (last) onFinish(updated)
  }
  if (index === total) return <Summary title={`Результат: ${score} з ${total}`} text={score === total ? 'Усі відповіді правильні!' : 'Повтори терміни на картках і спробуй ще раз.'} next={next} retry={() => {setIndex(0); setRound(round + 1); setScore(0)}} />
  const question = lesson.quiz[index]
  const extra = (lesson.id + index) % 3 + 1
  return <div className="exercise">
    <Steps label="Запитання" current={index + 1} total={total}/>
    <h3 aria-live="polite">{question[0]}</h3>
    <div className="answers" role="group" aria-label="Варіанти відповіді">
      {order.map((option, position) => {
        const active = selected === option
        const removed = hint && option !== 0 && option !== extra
        const state = checked && option === 0 ? 'good' : active ? (checked ? 'wrong' : 'selected') : ''
        return <button key={option} className={`answer ${state} ${removed ? 'eliminated' : ''}`} aria-pressed={active} disabled={checked || removed} onClick={() => setSelected(option)}>
          <span className="letter">{'ABCD'[position]}</span>
          <span>{question[option + 1]}</span>
          <span className="radio">{state === 'good' ? <Check size={14}/> : state === 'wrong' ? <X size={14}/> : null}</span>
        </button>
      })}
    </div>
    {checked && <div role="status" className={`explanation ${correct ? 'good' : 'wrong'}`}>
      <strong>{correct ? <CircleCheck size={18}/> : <CircleX size={18}/>}{correct ? 'Правильно!' : 'Не зовсім. Правильна відповідь: ' + question[1]}</strong>
      <p>{question[5]}</p>
    </div>}
    <div className="controls">
      {!checked ? <button className="hint" disabled={hint} onClick={() => {
        setHint(true)
        if (selected !== 0 && selected !== extra) setSelected(undefined)
      }}><Lightbulb size={18}/>{hint ? 'Залишилось 2 варіанти' : 'Підказка'}</button> : <span>Правильних: {score} з {index + 1}</span>}
      <Button className="primary" disabled={selected === undefined} onClick={check}>{!checked ? 'Перевірити' : last ? 'Результат' : 'Далі'} <ArrowRight/></Button>
    </div>
  </div>
}

export function Matching({lesson, next, onFinish}: ExerciseProps & {onFinish: () => void}) {
  const [term, setTerm] = useState<number>()
  const [wrong, setWrong] = useState<number>()
  const [pairs, setPairs] = useState<number[]>([])
  const [round, setRound] = useState(0)
  const order = permutations[[1, 3, 4, 7][(lesson.id + round) % 4]]
  function pair(index: number) {
    if (index !== term) return setWrong(index)
    const updated = [...pairs, index]
    setPairs(updated)
    setTerm(undefined)
    setWrong(undefined)
    if (updated.length === lesson.cards.length) onFinish()
  }
  if (pairs.length === lesson.cards.length) return <Summary title="Усі пари знайдено!" text="Ти правильно зіставив усі терміни з описами." retry={() => {setPairs([]); setRound(round + 1)}} next={next}/>
  return <div className="exercise">
    <Steps label="Знайдено пар:" current={pairs.length} total={lesson.cards.length}/>
    <h3>З’єднай термін із відповідним описом</h3>
    <p className="instruction" role="status">{wrong !== undefined ? 'Не та пара. Спробуй інший опис.' : term === undefined ? 'Обери термін ліворуч.' : 'Тепер обери опис праворуч.'}</p>
    <div className="pair-grid">
      <div>{lesson.cards.map(([title], index) => <button className={pairs.includes(index) ? 'good' : term === index ? 'selected' : ''} key={index} disabled={pairs.includes(index)} aria-pressed={term === index} onClick={() => {setTerm(index);setWrong(undefined)}}>{pairs.includes(index) && <Check size={16}/>}{title}</button>)}</div>
      <div>{order.map(index => <button key={index} disabled={term === undefined || pairs.includes(index)} className={pairs.includes(index) ? 'good' : wrong === index ? 'wrong' : ''} onClick={() => pair(index)}>{lesson.cards[index][1]}</button>)}</div>
    </div>
  </div>
}

export function Flashcards({lesson}: {lesson: Lesson}) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const total = lesson.cards.length
  function move(step: number) {
    setIndex((index + step + total) % total)
    setFlipped(false)
  }
  return <div className="exercise">
    <Steps label="Картка" current={index + 1} total={total}/>
    <button className={`flash ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)} aria-pressed={flipped}>
      <span>{flipped ? 'Опис' : 'Термін'}</span>
      <strong aria-live="polite">{lesson.cards[index][Number(flipped)]}</strong>
      <span><RefreshCw size={16}/> Перевернути картку</span>
    </button>
    <div className="controls"><Button variant="outline" onClick={() => move(-1)}><ArrowLeft/> Назад</Button><Button onClick={() => move(1)}>Далі <ArrowRight/></Button></div>
  </div>
}
