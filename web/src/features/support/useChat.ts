import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ApiError, getSessionEpoch } from '../../lib/http'
import { useAuth } from '../auth/useAuth'
import { clearMemory, createSession, listSessions, loadRoom, sendMessage } from './api'
import { isChatId, newTurn, type ChatTurn, type Room } from './conversation'

export function useSessionList() {
  const result = useInfiniteQuery({
    queryKey: ['chat-sessions', getSessionEpoch()],
    queryFn: ({ pageParam, signal }) => listSessions(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => meta.page < meta.last_page ? meta.page + 1 : undefined,
    retry: false, gcTime: 0,
  })
  const rows = result.data?.pages.flatMap(p => p.data) ?? []
  const sessions = [...new Map(rows.map(row => [row.ma_phien_chat, row])).values()]
  return { ...result, sessions }
}

type Problem = { message: string; reload?: boolean; trace?: string | null }
type Activity = 'loading' | 'sending' | 'clearing' | null

function problem(error: unknown): Problem {
  if (!(error instanceof ApiError)) return { message: 'Chưa đồng bộ được cuộc trò chuyện.' }
  const trace = error.requestId
  switch (error.status) {
    case 403: case 404:
      return { message: 'Không mở được phiên này. Hãy kiểm tra tài khoản hoặc chọn cuộc trò chuyện khác.', trace }
    case 409:
      return { message: 'Phiên đã thay đổi. Hãy kiểm tra lại nội dung và thứ tự xe trước khi gửi tiếp.', trace }
    case 419:
      return { message: 'Phiên xác thực đã hết hạn. Hãy tải lại cuộc trò chuyện trước khi gửi.', trace }
    case 422:
      return { message: error.errors.noi_dung?.[0] ?? 'Vui lòng kiểm tra lại tin nhắn.', trace }
    case 429:
      return { message: 'Bạn vừa gửi nhiều yêu cầu. Vui lòng đợi trước khi thử lại.', trace }
    default:
      return { message: error.message, trace }
  }
}

export function useChat() {
  const [params, navigate] = useSearchParams()
  const selected = params.get('phien') ?? 'moi'
  const { isCurrentSession } = useAuth()
  const queries = useQueryClient()
  const [room, setRoom] = useState<Room | null>(null)
  const [activity, setActivity] = useState<Activity>(null)
  const [issue, setIssue] = useState<Problem | null>(null)
  const [draft, setDraft] = useState('')
  const [consent, setConsent] = useState(false)
  const [retry, setRetry] = useState<ChatTurn | null>(null)
  const [wait, setWait] = useState({ from: 0, until: 0 })
  const [notice, setNotice] = useState('')
  const active = useRef<AbortController | null>(null)
  const created = useRef<string | null>(null)

  function start(state: Activity) {
    const controller = new AbortController()
    active.current = controller
    setActivity(state)
    setIssue(null)
    setNotice('')
    return controller.signal
  }

  function current(signal: AbortSignal) {
    return !signal.aborted && isCurrentSession()
  }

  function finish(signal: AbortSignal) {
    if (!current(signal) || active.current?.signal !== signal) return
    active.current = null
    setActivity(null)
  }

  function refreshList() {
    void queries.invalidateQueries({ queryKey: ['chat-sessions'] })
  }

  function report(error: unknown, reload = false) {
    if (error instanceof ApiError) {
      if (error.status === 429) {
        const from = Date.now()
        setWait({ from, until: from + (error.retryAfterSeconds ?? 60) * 1000 })
      }
      if ([401, 403, 404].includes(error.status)) {
        setRoom(null)
        setDraft('')
        setRetry(null)
        setConsent(false)
        reload = true
        refreshList()
      }
    }
    setIssue({ ...problem(error), reload })
  }

  async function reload(id: string, conflict?: Problem) {
    const signal = start('loading')
    try {
      const next = await loadRoom(id, signal)
      if (!current(signal)) return
      setRoom(next)
      if (retry && next.messages.some(m => m.nguoi_gui === 'bot' && m.ma_yeu_cau === retry.ma_yeu_cau)) {
        setRetry(null)
        setDraft('')
        setNotice('Tin nhắn đã được lưu.')
      }
      setIssue(conflict ?? null)
      refreshList()
    } catch (error) {
      if (current(signal)) report(error, true)
    } finally {
      finish(signal)
    }
  }

  const open = useEffectEvent((id: string) => {
    // Đổi URL sau khi tạo phiên không được hủy tin đầu tiên đang gửi.
    if (created.current === id) {
      created.current = null
      return
    }
    created.current = null
    active.current?.abort()
    active.current = null
    setRoom(null)
    setActivity(null)
    setIssue(null)
    setConsent(false)
    setRetry(null)
    setDraft('')
    setNotice('')
    if (id === 'moi') return
    if (isChatId(id)) void reload(id)
    else setIssue({ message: 'Mã cuộc trò chuyện không hợp lệ. Hãy chọn một phiên trong lịch sử.' })
  })
  useLayoutEffect(() => () => active.current?.abort(), [])
  useLayoutEffect(() => {
    // StrictMode có thể hủy lần mở đầu ngay sau khi gắn trang.
    if (created.current !== selected) active.current?.abort()
    let mounted = true
    queueMicrotask(() => {
      if (mounted) open(selected)
    })
    return () => { mounted = false }
  }, [selected])

  const locked = !!activity || !!issue?.reload || (selected !== 'moi' && !room) ||
    !!room && (room.session.chi_doc || room.session.che_do !== 'bot')

  function edit(value: string) {
    setDraft(value)
    if (!value.trim() || retry) setConsent(false)
    setRetry(null)
    setIssue(null)
    setNotice('')
  }

  async function change(action: 'send' | 'forget', input = draft) {
    if (active.current || locked || !isCurrentSession() || Date.now() < wait.until) return
    const text = input.trim()
    if (action === 'send' && (!text || [...text].length > 1000)) return
    const signal = start(action === 'send' ? 'sending' : 'clearing')
    if (action === 'send') setDraft(text)
    let base = room
    let turn: ChatTurn | null = null
    let sent = false
    try {
      if (!base) {
        const session = await createSession(signal)
        if (!current(signal)) return
        base = { session, messages: [], cursor: '0' }
        setRoom(base)
        created.current = session.ma_phien_chat
        navigate({ phien: session.ma_phien_chat }, { replace: true })
        refreshList()
      }
      const id = base.session.ma_phien_chat
      if (action === 'forget') {
        const session = await clearMemory(base.session, signal)
        if (!current(signal)) return
        setRoom({ ...base, session })
        setNotice('Đã xóa bộ nhớ. Các tin nhắn vẫn còn trong lịch sử.')
        setRetry(null)
        setConsent(false)
      } else {
        turn = retry ?? newTurn(base.session, text, consent && text === draft.trim())
        setConsent(false)
        const reply = await sendMessage(id, turn, signal)
        if (!current(signal)) return
        sent = true
        setRetry(null)
        setDraft('')
        // Tin bot trả về không chứa ID tin của khách. Đọc phần mới để lấy đúng hai ID.
        const next = await loadRoom(id, signal, base, reply)
        if (!current(signal)) return
        setRoom(next)
      }
      refreshList()
    } catch (error) {
      if (!current(signal)) return
      const status = error instanceof ApiError ? error.status : 0
      if ((status === 409 || status === 419) && base && !sent) {
        setRetry(null)
        setConsent(false)
        await reload(base.session.ma_phien_chat, problem(error))
        return
      }
      if (!sent && turn && (!status || status >= 500 || status === 429)) setRetry(turn)
      report(error, sent || action === 'forget' && (!status || status >= 500))
      if (sent) setNotice('Tin đã được gửi. Tải lại để xem câu trả lời.')
    } finally {
      finish(signal)
    }
  }

  return {
    selected, room, activity, issue, notice, locked, wait, draft, edit, retry, consent, setConsent,
    send: (input?: string) => change('send', input), forget: () => change('forget'),
    reload: () => reload(selected), select: (phien: string) => navigate({ phien }),
  }
}
