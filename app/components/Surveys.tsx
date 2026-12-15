'use client'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useCallback, useEffect, useState } from 'react'
import { BarChart3, Check, ClipboardList, Plus, RefreshCw } from 'lucide-react'
import { surveyCSV, surveyTopics, type SurveyAnswer, type SurveyQuestion, type SurveyView } from '@/lib/surveys'
import type { Role } from '@/lib/types'
import { matchesAcademySearch,parseLocalMinute } from '@/lib/academy-ui'
import { uiLanguage } from '@/lib/ui-language'
import { surveyText as t } from './Surveys.copy'
import Dialog from './Dialog'
import './Surveys.css'

type View = { items: SurveyView[] }
type Save = (body: Record<string, unknown>, notice?: string) => Promise<boolean>
type QuestionDraft = Pick<SurveyQuestion, 'prompt' | 'kind'> & { choices: string }

async function request(body?: Record<string, unknown>, resultId?: string, signal?: AbortSignal): Promise<View> {
  const response = await workspaceFetch('/api/surveys' + (resultId ? '?results=' + encodeURIComponent(resultId) : ''), {
    cache: 'no-store', signal:signal??AbortSignal.timeout(15000),
    ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'unavailable')
  return data
}
function showDate(value: string) {
  return new Intl.DateTimeFormat(uiLanguage(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}
function localDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function SurveyEditor({ survey, busy, error, save, onClose }: { survey?: SurveyView; busy: boolean; error: string; save: Save; onClose: () => void }) {
  const [id] = useState(() => survey?.id ?? crypto.randomUUID())
  const [title, setTitle] = useState(survey?.title ?? '')
  const [description, setDescription] = useState(survey?.description ?? '')
  const [topic, setTopic] = useState(survey?.topic ?? 'other')
  const [audience, setAudience] = useState(survey?.audience ?? 'star')
  const [privacy, setPrivacy] = useState(survey?.privacy ?? 'confidential')
  const [opens, setOpens] = useState(() => localDate(new Date(survey?.opensAt ?? Date.now() - 5 * 60000)))
  const [closes, setCloses] = useState(() => localDate(new Date(survey?.closesAt ?? Date.now() + 14 * 86400000)))
  const [questions, setQuestions] = useState<QuestionDraft[]>(() => survey?.questions.map(q => ({ prompt: q.prompt, kind: q.kind, choices: q.options.join('\n') })) ?? [{ prompt: '', kind: 'choice', choices: '' }])
  const [formError, setFormError] = useState('')
  function revise(index: number, changes: Partial<QuestionDraft>) {
    setQuestions(current => current.map((q, i) => i === index ? { ...q, ...changes } : q))
  }
  return <Dialog title={t(survey ? 'edit' : 'create')} onClose={onClose} className="survey-dialog">
    <form className="survey-form" onSubmit={async event => {
      event.preventDefault(); setFormError('')
      const begin=parseLocalMinute(opens),end=parseLocalMinute(closes)
      if(!begin||!end||end<=begin) return setFormError(t('invalid_survey'))
      const body = { action: 'save', id, version: survey?.version ?? 0, title, description, topic, audience, privacy, opensAt: begin.toISOString(), closesAt: end.toISOString(),
        questions: questions.map(q => ({ prompt: q.prompt, kind: q.kind, options: q.choices.split('\n').map(line => line.trim()).filter(Boolean) })) }
      if (await save(body)) onClose()
    }}>
      <label className="field-label">{t('title')}<input className="input" value={title} onChange={e => setTitle(e.target.value)} required minLength={3} maxLength={110}/></label>
      <label className="field-label">{t('description')}<textarea className="input" rows={3} maxLength={500} value={description} onChange={e => setDescription(e.target.value)}/></label>
      <div className="survey-fields">
        <label className="field-label">{t('topic')}<select className="input" value={topic} onChange={e => setTopic(e.target.value as SurveyView['topic'])}>{surveyTopics.map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
        <label className="field-label">{t('audience')}<select className="input" value={audience} onChange={e => setAudience(e.target.value as SurveyView['audience'])}>{['star','host','all'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
      </div>
      <label className="field-label">{t('privacy')}<select className="input" value={privacy} onChange={e => setPrivacy(e.target.value as SurveyView['privacy'])}><option value="confidential">{t('confidential')}</option><option value="identified">{t('identified')}</option></select></label>
      <p className="survey-note">{t(privacy === 'confidential' ? 'confidentialInfo' : 'identifiedInfo')}</p>
      <div className="survey-fields">
        <label className="field-label">{t('opens')}<input className="input" type="datetime-local" value={opens} onChange={e => setOpens(e.target.value)} required/></label>
        <label className="field-label">{t('closes')}<input className="input" type="datetime-local" value={closes} onChange={e => setCloses(e.target.value)} required/></label>
      </div>
      <p className="survey-note">{t('localTime')}</p>
      {questions.map((q, i) => <fieldset key={i} className="survey-question">
        <legend>{t('question')} {i + 1}</legend>
        <label className="field-label">{t('question')}<input className="input" required minLength={3} maxLength={220} value={q.prompt} onChange={e => revise(i, { prompt: e.target.value })}/></label>
        <label className="field-label">{t('kind')}<select className="input" value={q.kind} onChange={e => revise(i, { kind: e.target.value as SurveyQuestion['kind'] })}>{['choice','multiple','scale','text'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
        {(q.kind === 'choice' || q.kind === 'multiple') && <label className="field-label">{t('options')}<textarea className="input" rows={3} maxLength={680} required value={q.choices} onChange={e => revise(i, { choices: e.target.value })}/></label>}
        {questions.length > 1 && <button type="button" className="secondary-button" onClick={() => setQuestions(current => current.filter((_, index) => index !== i))}>{t('removeQuestion')}</button>}
      </fieldset>)}
      <button type="button" className="secondary-button" disabled={questions.length >= 8} onClick={() => setQuestions(current => [...current, { prompt: '', kind: 'choice', choices: '' }])}><Plus size={16}/>{t('addQuestion')}</button>
      {(formError || error) && <p className="survey-error" role="alert">{formError || error}</p>}
      <div className="survey-actions"><button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button><button className="primary" type="submit" disabled={busy}>{t('save')}</button></div>
    </form>
  </Dialog>
}

function SurveyBallot({ survey, busy, error, save, onClose }: { survey: SurveyView; busy: boolean; error: string; save: Save; onClose: () => void }) {
  const [answers, setAnswers] = useState<(SurveyAnswer | null)[]>(() => survey.questions.map(q => q.kind === 'text' ? '' : q.kind === 'multiple' ? [] : null))
  const [consent, setConsent] = useState(false)
  const hasText = survey.questions.some(q => q.kind === 'text')
  const complete = answers.every((answer, i) => survey.questions[i].kind === 'text' || (Array.isArray(answer) ? answer.length > 0 : answer !== null))
  function setAnswer(i: number, answer: SurveyAnswer) { setAnswers(current => current.map((previous, index) => index === i ? answer : previous)) }
  return <Dialog title={survey.title} onClose={onClose} className="survey-dialog">
    <form className="survey-form" onSubmit={async e => {
      e.preventDefault()
      if (await save({ action: 'respond', id: survey.id, version: survey.version, answers, acceptText: consent }, 'submitted')) onClose()
    }}>
      <p className="survey-note">{t(survey.privacy === 'confidential' ? 'confidentialInfo' : 'identifiedInfo')} {t('resultsPrivacy')}</p>
      {survey.questions.map((q, i) => <fieldset className="survey-question" key={i}>
        <legend>{i + 1}. {q.prompt}</legend>
        {q.kind === 'text' ? <textarea aria-label={q.prompt} className="input" rows={3} maxLength={280} value={String(answers[i] ?? '')} onChange={e => setAnswer(i, e.target.value)}/> :
          (q.kind === 'scale' ? ['1','2','3','4','5'] : q.options).map((option, index) => {
            const value = q.kind === 'scale' ? index + 1 : index
            const multiple = q.kind === 'multiple'
            const choices = Array.isArray(answers[i]) ? answers[i] as number[] : []
            return <label className="survey-option" key={index}>
              <input type={multiple ? 'checkbox' : 'radio'} name={'question-' + i} checked={multiple ? choices.includes(value) : answers[i] === value}
                onChange={() => setAnswer(i, multiple ? choices.includes(value) ? choices.filter(choice => choice !== value) : [...choices, value] : value)}/>
              <span>{option}</span>
            </label>
          })}
        {q.kind === 'scale' && <p className="survey-note">{t('scaleLow')} · {t('scaleHigh')}</p>}
      </fieldset>)}
      {hasText && <label className="survey-option survey-consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/><span>{t('consent')}</span></label>}
      {error && <p className="survey-error" role="alert">{error}</p>}
      <div className="survey-actions"><button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button><button type="submit" className="primary" disabled={busy || !complete || hasText && !consent}>{t('submit')}</button></div>
    </form>
  </Dialog>
}

function Results({ survey, onClose }: { survey: SurveyView; onClose: () => void }) {
  const result = survey.result
  function download() {
    if (!result || result.withheld) return
    const rows: Array<Array<string | number>> = [[t('title'), survey.title], [t('total'), result.total ?? 0], [t('question'), t('answer'), t('count')]]
    survey.questions.forEach((question, i) => {
      const answers = result.questions[i]
      if (question.kind === 'text') for (const comment of answers.comments) rows.push([question.prompt, comment.text, comment.count])
      else for (let j = 0; j < answers.counts.length; j++) rows.push([question.prompt, question.kind === 'scale' ? j + 1 : question.options[j], answers.counts[j]])
    })
    const url = URL.createObjectURL(new Blob(['\uFEFF' + surveyCSV(rows)], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url; link.download = 'coded-survey-results.csv'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <Dialog title={survey.title} onClose={onClose} className="survey-dialog">
    {result && <>
      <p className="survey-note">{result.total === null ? t('confidentialTotal') : t('total') + ' · ' + result.total}</p>
      {result.withheld ? <p className="survey-note">{t('withheld')}</p> : <>
        <div className="survey-results">
          {survey.questions.map((q, i) => <section className="survey-question" key={i}><h3>{q.prompt}</h3>
            {q.kind === 'text' ? result.questions[i].comments.length ? <ul>{result.questions[i].comments.map(item => <li key={item.text}>{item.text} <span>({item.count})</span></li>)}</ul> : <p>{t('noText')}</p> :
              result.questions[i].counts.map((count, j) => <div className="survey-result-row" key={j}><div><span>{q.kind === 'scale' ? j + 1 : q.options[j]}</span><strong>{count}</strong></div>
                <meter min={0} max={result.total || 1} value={count} aria-label={q.kind === 'scale' ? String(j + 1) : q.options[j]}/></div>)}
            {q.kind === 'multiple' && <p className="survey-note">{t('multipleDenominator')}</p>}
          </section>)}
        </div>
        <button type="button" className="primary" onClick={download}>{t('export')}</button>
      </>}
    </>}
  </Dialog>
}

export default function Surveys({ role }: { role: Role }) {
  const [items, setItems] = useState<SurveyView[] | null>(null)
  const [page,setPage] = useState(0)
  const [query,setQuery] = useState(''),[phase,setPhase]=useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editor, setEditor] = useState<SurveyView | 'new' | null>(null)
  const [ballot, setBallot] = useState<SurveyView | null>(null)
  const [results, setResults] = useState<SurveyView | null>(null)
  const admin = role === 'admin'
  const filtered=(items??[]).filter(item=>(!phase||(phase==='answered'?item.answered:item.phase===phase))&&matchesAcademySearch(query,[item.title,item.description,t(item.topic),...item.questions.map(q=>q.prompt)]))
    .sort((a,b)=>Number(b.phase==='open'&&!b.answered)-Number(a.phase==='open'&&!a.answered))
  const pageSize = 12, count=filtered.length
  const currentPage = Math.min(page,Math.max(0,Math.ceil(count/pageSize)-1))
  const start = currentPage*pageSize
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try { const next=await request(undefined,undefined,signal);if(!signal?.aborted)setItems(next.items) } catch (err) { if (!signal?.aborted) setError(t(err instanceof Error ? err.message : 'unavailable')) }
  }, [])
  useEffect(() => { const controller = new AbortController(); void refresh(controller.signal); return () => controller.abort() }, [refresh])
  const save: Save = async (body, message = 'updated') => {
    setNotice('');setError('');if(!navigator.onLine){setError(t('offline'));return false}setBusy(true)
    try { setItems((await request(body)).items); setNotice(t(message)); return true }
    catch (err) { setError(t(err instanceof Error ? err.message : 'unavailable')); return false }
    finally { setBusy(false) }
  }
  async function openResults(id: string) {
    setBusy(true); setError('')
    try { setResults((await request(undefined, id)).items.find(item => item.id === id) ?? null) }
    catch (err) { setError(t(err instanceof Error ? err.message : 'unavailable')) } finally { setBusy(false) }
  }
  function act(action: string, item: SurveyView) {
    if (action === 'close' && !window.confirm(t('closeConfirm')) || action === 'archive' && !window.confirm(t('archiveConfirm'))) return
    void save({ action, id: item.id, version: item.version })
  }
  return <div className="survey-page">
    <header className="survey-banner">{role==='star'&&<SectionPhoto scene="prototype"/>}<div className="survey-mark"><ClipboardList size={22}/></div><div><h1>{t('heading')}</h1><p>{t(admin ? 'subheading' : 'starIntro')}</p></div><div className="survey-actions">
      {admin && <button type="button" className="primary" onClick={() => {setError('');setEditor('new')}}><Plus size={17}/>{t('create')}</button>}
      <button type="button" className="secondary-button" onClick={() => void refresh()}><RefreshCw size={16}/>{t('refresh')}</button>
    </div></header>
    {error && <p role="alert" className="survey-error">{error}</p>}
    {notice && <p role="status" className="survey-notice">{notice}</p>}
    {items === null && !error && <p role="status">{t('loading')}</p>}
    {items&&items.length>0&&<div className="survey-filters"><label>{t('search')}<input type="search" className="input" value={query} placeholder={t('searchHint')} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label><label>{t('filterStatus')}<select className="input" value={phase} onChange={e=>{setPhase(e.target.value);setPage(0)}}><option value="">{t('anyStatus')}</option>{(admin?['draft','upcoming','open','closed','archived']:['upcoming','open','answered','closed']).map(value=><option value={value} key={value}>{t(value==='answered'?'completed':value)}</option>)}</select></label>{(query||phase)&&<button type="button" className="secondary-button" onClick={()=>{setPage(0);setPhase('');setQuery('')}}>{t('clearFilters')}</button>}</div>}
    {items&&items.length>0&&count===0&&<p className="survey-note" role="status">{t('noMatches')}</p>}
    {items?.length === 0 && <div className="survey-card"><h2>{t('empty')}</h2><p>{admin ? t('emptyAdmin') : t('emptyStar')}</p></div>}
    {count>pageSize&&<nav className="survey-pagination" aria-label={t('pagination')}><button type="button" className="secondary-button" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>{t('previous')}</button><span role="status" aria-live="polite">{start+1}–{Math.min(start+pageSize,count)} {t('of')} {count}</span><button type="button" className="secondary-button" disabled={start+pageSize>=count} onClick={()=>setPage(currentPage+1)}>{t('next')}</button></nav>}
    <div className="survey-list">{filtered.slice(start,start+pageSize).map(item => <article className="survey-card" key={item.id}>
      <div className="survey-tags"><span>{t(item.phase)}</span><span>{t(item.topic)}</span><span>{t(item.audience)}</span>{item.answered && <span><Check size={14}/>{t('completed')}</span>}</div>
      <h2>{item.title}</h2><p>{item.description}</p>
      <p className="survey-note">{t('opens')} · {showDate(item.opensAt)} · {t('closes')} · {showDate(item.closesAt)} <span>({Intl.DateTimeFormat().resolvedOptions().timeZone})</span></p>
      <p className="survey-note">{t('privacy')} · {t(item.privacy)} · {item.questions.length} {t(item.questions.length===1?'oneQuestion':'manyQuestions')}</p>
      {admin && item.result !== undefined && <p className="survey-note">{t('resultsPrivacy')}</p>}
      <div className="survey-actions">
        {admin ? <>
          {item.phase === 'draft' && <><button type="button" className="secondary-button" onClick={() => {setError('');setEditor(item)}} disabled={busy}>{t('edit')}</button><button type="button" className="primary" onClick={() => act('publish', item)} disabled={busy}>{t('publish')}</button></>}
          {(item.phase === 'open' || item.phase === 'upcoming') && <button type="button" className="secondary-button" disabled={busy} onClick={() => act('close', item)}>{t('close')}</button>}
          {item.phase !== 'draft' && <button type="button" className="secondary-button" disabled={busy} onClick={() => void openResults(item.id)}><BarChart3 size={17}/>{t('results')}</button>}
          {(item.phase === 'closed' || item.phase === 'draft') && <button type="button" className="secondary-button" disabled={busy} onClick={() => act('archive', item)}>{t('archive')}</button>}
          {typeof item.responseTotal === 'number' && <span className="survey-note">{t('total')} · {item.responseTotal}</span>}
        </> : item.phase === 'open' && !item.answered && <button type="button" className="primary" disabled={busy} onClick={() => {setError('');setBallot(item)}}>{t('respond')}</button>}
      </div>
    </article>)}</div>
    {editor && <SurveyEditor survey={editor === 'new' ? undefined : editor} busy={busy} error={error} save={save} onClose={() => {setEditor(null);setError('')}}/>}
    {ballot && <SurveyBallot survey={ballot} busy={busy} error={error} save={save} onClose={() => {setBallot(null);setError('')}}/>}
    {results && <Results survey={results} onClose={() => setResults(null)}/>}
  </div>
}
