import { http } from '../../lib/http'
import { citationPath, citedText, isChatId, readHistory, versions } from './conversation'
import type { ChatMessage, ChatSession, ChatTurn, Citation, HistoryPage, Room } from './conversation'

const sessions = '/api/v1/chat/sessions'

export async function loadCitation(ref: Citation, signal: AbortSignal) {
  const { data } = await http.get(citationPath(ref), { signal })
  return citedText(ref, data.data)
}

type SessionPage = { data: ChatSession[]; meta: { page: number; last_page: number } }

function path(id: string) {
  if (!isChatId(id)) throw new Error('Mã phiên không hợp lệ.')
  return sessions + '/' + id
}

function sessionData(session: ChatSession, id?: string) {
  if (!isChatId(session.ma_phien_chat) || (id && id !== session.ma_phien_chat) || !session.bo_loc) {
    throw new Error('Không nhận diện được phiên.')
  }
  versions(session)
  return session
}

export async function listSessions(page: number, signal: AbortSignal) {
  const { data } = await http.get<SessionPage>(sessions, { params: { page, per_page: 12 }, signal })
  data.data.forEach(session => sessionData(session))
  return data
}

export async function createSession(signal: AbortSignal) {
  const { data } = await http.post<{ data: ChatSession }>(sessions, {}, { signal })
  return sessionData(data.data)
}

export async function loadRoom(id: string, signal: AbortSignal, previous?: Room, live?: ChatMessage): Promise<Room> {
  const url = path(id)
  const session = async (request: AbortSignal) => {
    const { data } = await http.get<{ data: ChatSession }>(url, { signal: request })
    return sessionData(data.data, id)
  }
  const history = (request: AbortSignal) => readHistory(id, async after_id => {
    const response = await http.get<HistoryPage>(url + '/messages', { params: { after_id, per_page: 50 }, signal: request })
    return response.data
  }, request, previous, live)
  // Mở lịch sử vẫn kiểm tra phiên trước. Sau một POST thành công, hai GET
  // cùng kiểm quyền và chỉ hiển thị khi đã đối chiếu đủ cả hai kết quả.
  if (!live || !previous) return { session: await session(signal), ...await history(signal) }

  const cancel = new AbortController()
  const request = AbortSignal.any([signal, cancel.signal])
  try {
    const [current, messages] = await Promise.all([session(request), history(request)])
    return { session: current, ...messages }
  } catch (error) {
    cancel.abort()
    throw error
  }
}

export async function sendMessage(id: string, turn: ChatTurn, signal: AbortSignal) {
  const { data } = await http.post<{ data: ChatMessage }>(path(id) + '/messages', turn, { signal })
  const message = data.data
  if (message.ma_phien_chat !== id || message.ma_yeu_cau !== turn.ma_yeu_cau ||
      message.nguoi_gui !== 'bot' || !isChatId(message.ma_tin_nhan)) {
    throw new Error('Chưa nhận được phản hồi của trợ lý.')
  }
  return message
}

export async function clearMemory(session: ChatSession, signal: AbortSignal) {
  const id = session.ma_phien_chat
  const { data } = await http.delete<{ data: ChatSession }>(path(id) + '/memory', {
    data: versions(session), signal,
  })
  return sessionData(data.data, id)
}
