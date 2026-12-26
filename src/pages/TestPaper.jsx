/* Taking a test and reading the result. The server keeps the time; this page only shows it. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Cover from '../components/Cover.jsx'
import Seo from '../components/Seo.jsx'
import { Button, Loaded, Notice, date, useAction } from '../components/ui.jsx'
import { getChapter } from '../data/resources.js'
import { api, useApi } from '../lib/api.js'
import { Rich } from '../lib/math.jsx'
import { Ring, useLearning } from './Account.jsx'

const clock = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].filter((n, i) => i || n).map((n) => String(n).padStart(2, '0')).join(':')

export function TestIntro() {
  const { id } = useParams()
  const learning = useLearning()
  const nav = useNavigate()
  const act = useAction()
  const start = () => act.run(async () => nav(`/student/attempt/${(await api(`/tests/${id}/start`, {})).id}`, { replace: true }))
  return (
    <Loaded from={learning}>{(d) => {
      const t = d.tests.find((x) => x.id === id)
      if (!t) return <Notice title="This test is not in your account"><Button to="/student/tests">My Tests</Button></Notice>
      return (
        <>
          <Seo title={t.title} noindex />
          <div className="tile course">
            <Cover about={t.title.replace(/test/gi, '')} offering="neet-test-series" />
            <div>
              <h1>{t.title}</h1>
              <dl className="facts-row"><div><dt>Questions</dt><dd>{t.count}</dd></div><div><dt>Minutes</dt><dd>{t.minutes}</dd></div><div><dt>Marks</dt><dd>+{t.right}{t.wrong > 0 && ` / −${t.wrong}`}</dd></div></dl>
              {t.instructions && t.instructions.split(/\n+/).map((p) => <p key={p}>{p}</p>)}
              <p>{t.attemptsAllowed === 1 ? 'You can take this test once.' : `You can take this test ${t.attemptsAllowed} times.`} The clock keeps running if you close the page. Your answers are saved as you choose them.</p>
              <div className="actions"><Button onClick={start} disabled={act.busy}>{t.state === 'resume' ? 'Continue test' : 'Start test'}</Button><Button kind="quiet" to="/student/tests">Not now</Button></div>
            </div>
          </div>
          {act.problem}
        </>
      )
    }}</Loaded>
  )
}

export function Attempt() {
  const { id } = useParams()
  const nav = useNavigate()
  const paper = useApi(`/attempts/${id}`)
  const over = !!paper.data?.submitted
  useEffect(() => { if (over) nav(`/student/results/${id}`, { replace: true }) }, [over, id, nav])
  return <div className="wrap band"><Loaded from={paper}>{(p) => (p.submitted ? null : <Paper key={p.id} paper={p} />)}</Loaded></div>
}

function Paper({ paper }) {
  const nav = useNavigate()
  const [answers, setAnswers] = useState(paper.answers)
  const [flags, setFlags] = useState(() => new Set())
  const [at, setAt] = useState(0)
  const [ask, setAsk] = useState(false)
  const [problem, setProblem] = useState(null)
  // Counts from when the paper arrived, on a clock that ignores changes to the device's time.
  const [began] = useState(() => performance.now())
  const [left, setLeft] = useState(paper.left)
  const saving = useRef(Promise.resolve())
  const failed = useRef(new Map())
  const q = paper.questions[at]
  const act = useAction()

  const send = useCallback((question, option) => {
    failed.current.set(question, option)
    // One at a time and in order, so the last choice is the one that counts.
    saving.current = saving.current.then(async () => {
      for (const [k, v] of failed.current) {
        try {
          await api(`/attempts/${paper.id}/answer`, { question: k, option: v })
          if (failed.current.get(k) === v) failed.current.delete(k)
          setProblem(null)
        } catch (e) {
          if (e.code === 'over') return failed.current.clear()
          setProblem('Your last answer is not saved yet. Check your connection; we keep trying.')
          return
        }
      }
    })
    return saving.current
  }, [paper.id])
  const retry = useCallback(() => { const [first] = failed.current; return first ? send(...first) : saving.current }, [send])

  const submit = useCallback(async () => {
    await retry()
    await api(`/attempts/${paper.id}/submit`, {})
    nav(`/student/results/${paper.id}`, { replace: true })
  }, [paper.id, nav, retry])

  const ended = left <= 0
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, paper.left - Math.floor((performance.now() - began) / 1000))), 500)
    const again = setInterval(retry, 8000)
    return () => { clearInterval(t); clearInterval(again) }
  }, [paper.left, began, retry])
  useEffect(() => {
    if (!ended) return
    let live = true
    const hand = () => submit().catch(() => { if (live) { setProblem('Time is up. We are handing in your saved answers.'); setTimeout(() => live && hand(), 4000) } })
    hand()
    return () => { live = false }
  }, [ended, submit])

  const pick = (option) => {
    setAnswers((a) => { const { [q.id]: _, ...rest } = a; return option === null ? rest : { ...rest, [q.id]: option } })
    send(q.id, option)
  }
  const flag = () => setFlags((f) => { const n = new Set(f); n.delete(q.id) || n.add(q.id); return n })
  const done = Object.keys(answers).length
  const total = paper.questions.length
  return (
    <div className="paper">
      <Seo title={paper.title} noindex />
      <header className="paper-head">
        <h1>{paper.title}</h1>
        <p className={left < 300 ? 'timer low' : 'timer'} role="timer"><span className="sr">Time left </span>{clock(left)}</p>
      </header>
      <p className="sr" role="status">{left === 300 ? 'Five minutes left.' : left === 60 ? 'One minute left.' : ''}</p>
      {problem && <Notice tone="warn" role="alert">{problem}</Notice>}
      <div className="mcq" key={q.id}>
        <h2 className="mcq-q"><small>Question {at + 1} of {total}</small><Rich>{q.question}</Rich></h2>
        <fieldset disabled={ended}>
          <legend className="sr">Choose an answer</legend>
          {q.options.map((o, i) => (
            <label key={i} className="opt">
              <input type="radio" name={q.id} checked={answers[q.id] === i} onChange={() => pick(i)} />
              <span className="opt-key">{'ABCDEF'[i]}</span><span className="opt-text"><Rich>{o}</Rich></span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="actions">
        <Button kind="secondary" disabled={!at} onClick={() => setAt(at - 1)}>Previous</Button>
        {at < total - 1 && <Button onClick={() => setAt(at + 1)}>Next</Button>}
        <Button kind="quiet" aria-pressed={flags.has(q.id)} onClick={flag}>{flags.has(q.id) ? 'Remove mark' : 'Mark to review'}</Button>
        {answers[q.id] !== undefined && <Button kind="quiet" onClick={() => pick(null)}>Clear answer</Button>}
      </div>
      <nav aria-label="Questions"><ol className="palette">
        {paper.questions.map((x, i) => <li key={x.id}><button type="button" className={`${answers[x.id] !== undefined ? 'is-done' : ''} ${flags.has(x.id) ? 'is-flagged' : ''}`} aria-current={i === at ? 'step' : undefined} aria-label={`Question ${i + 1}${answers[x.id] !== undefined ? ', answered' : ''}${flags.has(x.id) ? ', marked to review' : ''}`} onClick={() => setAt(i)}>{i + 1}</button></li>)}
      </ol></nav>
      <p className="small">{done} of {total} answered{flags.size > 0 && `, ${flags.size} marked to review`}.</p>
      {ask ? (
        <Notice title="Hand in your test?" role="alertdialog" aria-label="Hand in your test?">
          <p>{done < total ? `${total - done} ${total - done === 1 ? 'question has' : 'questions have'} no answer. ` : ''}You cannot change anything afterwards.</p>
          <div className="actions"><Button disabled={act.busy} onClick={() => act.run(submit)}>Hand in now</Button><Button kind="secondary" onClick={() => setAsk(false)}>Keep working</Button></div>
          {act.problem}
        </Notice>
      ) : <Button kind="gold" onClick={() => setAsk(true)}>Hand in test</Button>}
    </div>
  )
}

export function Result() {
  const { id } = useParams()
  const data = useApi(`/attempts/${id}`)
  return (
    <Loaded from={data}>{(d) => {
      if (!d.submitted) return <Notice title="This test is still open"><Button to={`/student/attempt/${id}`}>Continue test</Button></Notice>
      if (d.waiting) return <><header className="desk-head"><div><h1>{d.title}</h1></div></header><Notice tone="good" title="Your test has been handed in."><p>We will tell you when the result is released.</p><Button to="/student/tests">My Tests</Button></Notice></>
      const r = d.result
      const chapters = {}
      for (const q of d.questions) {
        const c = (chapters[q.chapter || ''] ??= { right: 0, total: 0 })
        c.total++
        if (d.answers[q.id] === q.answer) c.right++
      }
      const names = Object.keys(chapters).filter(Boolean)
      return (
        <>
          <Seo title={`Result: ${d.title}`} noindex />
          <header className="desk-head"><div><h1>{d.title}</h1><p>Handed in on {date(d.submitted)}</p></div></header>
          <div className="tile result">
            <Ring value={r.score} max={r.max} big />
            <dl className="facts-row"><div><dt>Score</dt><dd>{r.score}<small> of {r.max}</small></dd></div><div><dt>Correct</dt><dd>{r.correct}</dd></div><div><dt>Wrong</dt><dd>{r.wrong}</dd></div><div><dt>Left out</dt><dd>{r.skipped}</dd></div></dl>
          </div>
          {names.length > 0 && (
            <section className="desk-sec"><header><h2>By chapter</h2></header>
              <ul className="tile sheet bars">{names.map((c) => <li key={c}><span>{getChapter(c) ? <Link to={`/physics-universe/chapters/${c}`}>{getChapter(c).name}</Link> : c}</span><progress max={chapters[c].total} value={chapters[c].right} aria-hidden="true" /><b className="num">{chapters[c].right} of {chapters[c].total}</b></li>)}</ul>
            </section>
          )}
          <section className="desk-sec"><header><h2>Questions and solutions</h2></header>
            <ol className="tile sheet review-list">
              {d.questions.map((q, i) => {
                const mine = d.answers[q.id]
                return (
                  <li key={q.id}>
                    <details open={mine !== undefined && mine !== q.answer}>
                      <summary><span>{i + 1}. <Rich>{q.question}</Rich></span><span className={`tag ${mine === undefined ? '' : mine === q.answer ? 'tag-ready' : 'tag-failed'}`}>{mine === undefined ? 'Left out' : mine === q.answer ? 'Correct' : 'Wrong'}</span></summary>
                      <ul>{q.options.map((o, k) => <li key={k} className={`opt ${k === q.answer ? 'is-right' : k === mine ? 'is-wrong' : ''}`}><span className="opt-key">{'ABCDEF'[k]}</span><span><Rich>{o}</Rich></span>{k === q.answer ? <span className="opt-mark">Correct answer</span> : k === mine && <span className="opt-mark">Your answer</span>}</li>)}</ul>
                      {q.solution && <div className="answer"><b>Solution</b>{q.solution.split('\n').map((s, k) => <p key={k}><Rich>{s}</Rich></p>)}</div>}
                    </details>
                  </li>
                )
              })}
            </ol>
          </section>
          <div className="actions"><Button to="/student/tests">My Tests</Button><Button kind="secondary" to="/ask-agarwal-sir/submit">Ask about a question</Button></div>
        </>
      )
    }}</Loaded>
  )
}
