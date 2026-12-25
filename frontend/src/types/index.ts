// 墨笺 · Inkwell Journal 类型定义

/** 用户身份 */
export interface User {
  id?: string
  name: string
  email: string
  guest?: boolean
  loginAt?: number
}

/** 登录 / 注册响应 */
export interface AuthResponse {
  access_token: string
  user: User
}

/** 日记条目 */
export interface Entry {
  id: string
  title: string
  subtitle?: string
  content: string // 富文本 HTML
  tags: string[]
  date: number | string // timestamp 或 ISO 字符串
  createdAt?: string
  updatedAt?: string
}

/** 章节 */
export interface Chapter {
  id: string
  name: string
  entries: Entry[]
  sortOrder?: number
}

/** 日记本 / 书 */
export interface Journal {
  id: string
  name: string
  description?: string
  desc?: string // 兼容原型字段
  color: string
  coverImage?: string | null
  chapters: Chapter[]
  sortOrder?: number
}

/** 创建日记本入参 */
export interface CreateJournalInput {
  name: string
  description?: string
  color?: string
  coverImage?: string | null
}

/** 创建章节入参 */
export interface CreateChapterInput {
  journalId: string
  name: string
}

/** 创建条目入参 */
export interface CreateEntryInput {
  chapterId: string
  title?: string
  subtitle?: string
  content?: string
  tags?: string[]
  date?: number | string
}

/** 更新条目入参 */
export interface UpdateEntryInput {
  title?: string
  subtitle?: string
  content?: string
  tags?: string[]
  date?: number | string
}

/** 问书架：请求参数 */
export interface AskInput {
  question: string
  journalId?: string
  chapterId?: string
  topK?: number
  /** 用户自带的模型配置：仅随本次请求发送，不落库（见问书架「模型设置」） */
  baseUrl?: string
  apiKey?: string
  chatModel?: string
  embeddingModel?: string
}

/** 问书架：命中的日记出处 */
export interface AskCitation {
  index: number
  entryId: string
  title: string | null
  date: string
  journal: string
  chapter: string
  score: number
  text: string
}

/** 问书架：回答与引用 */
export interface AskResponse {
  answer: string
  citations: AskCitation[]
  mode: 'hybrid' | 'keyword'
  /** 本次问答落库后的历史记录 id；后端支持历史记录时返回 */
  id?: string
  createdAt?: string
}

/** 问书架：历史记录条目 */
export interface AskHistoryItem {
  id: string
  question: string
  answer: string
  citations: AskCitation[]
  mode: 'hybrid' | 'keyword' | null
  createdAt: string
}

/** 6 种封面色 */
export const BOOK_COLORS: { name: string; value: string }[] = [
  { name: '朱砂红', value: '#8a2f1f' },
  { name: '鎏金', value: '#9a7b3a' },
  { name: '墨绿', value: '#5a6b3a' },
  { name: '深褐', value: '#4a3a2a' },
  { name: '藏青', value: '#2a3a5a' },
  { name: '紫檀', value: '#5a2a4a' },
]
