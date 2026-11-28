export interface PlanCategory {
  id: string
  name: string
  collapsed: boolean
  sortOrder: number
  createdAt: number
  updatedAt: number
}

export interface PlanItem {
  id: string
  categoryId: string
  title: string
  completed: boolean
  completedAt?: number
  note: string
  dueDate?: string // YYYY-MM-DD
  dueTime?: string // HH:mm
  sortOrder: number
  createdAt: number
  updatedAt: number
}

export interface Inspiration {
  id: string
  content: string
  createdAt: number
  updatedAt: number
}

export interface BackupPayload {
  version: 1
  exportedAt: number
  categories: PlanCategory[]
  items: PlanItem[]
  inspirations: Inspiration[]
}

export type ThemeMode = 'system' | 'light' | 'dark'
export type ActiveTab = 'plans' | 'inspirations'
