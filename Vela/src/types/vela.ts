export type ViewType =
  | 'dashboard'
  | 'agenda'
  | 'day'
  | 'week'
  | 'month'
  | 'year'
  | 'timetable'
  | 'habits'
  | 'todo'
  | 'timer';

export type ItemType = 'event' | 'task' | 'note' | 'countdown';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type PriorityType = "low" | "medium" | "high" | "normal";
export type SlotType = 'class' | 'lunch' | 'free';
export type WidgetSize = 'small' | 'medium' | 'large';

export interface UserProfile {
  theme: 'light' | 'dark';
  brandColor: string;
  startView: ViewType;
  weekStart: 0 | 1;
  timeFormat: '24' | '12';
  yearFormat: 'be' | 'ad';
  showHolidays: boolean;
  showWanPhra?: boolean;
  showLunar: boolean;
  notificationsEnabled: boolean;
  defaultReminders: number[];
  homeWidgetEnabled?: boolean;
  homeWidgetToken?: string;
  homeWidgetSize?: WidgetSize;
}

export interface PublicTimetableWidgetPayload {
  ownerUid: string;
  updatedAt: number;
  theme: 'light' | 'dark';
  brandColor: string;
  timeFormat: '24' | '12';
  weekStart: 0 | 1;
  defaultSize: WidgetSize;
  slots: Array<{
    dayOfWeek: number;
    slotType: SlotType;
    subject: string;
    startTime: string;
    endTime: string;
    room: string;
    color: string;
  }>;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface VelaItem {
  id: string;
  type: ItemType;
  title: string;
  allDay: boolean;
  recurrence: RecurrenceType;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  categoryId: string;
  priority: PriorityType;
  location: string;
  link: string;
  reminders: number[];
  details: string;
  completed?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  targetDays: number[];
  logs: Record<string, boolean>;
  createdAt?: number;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: number;
  slotType: SlotType;
  subject: string;
  startTime: string;
  endTime: string;
  room: string;
  color: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  createdAt?: number;
}

export interface TodoSection {
  id: string;
  title: string;
}

export interface TodoList {
  id: string;
  name: string;
  color: string;
  sections: TodoSection[];
  createdAt?: number;
}

export interface TodoItem {
  id: string;
  listId: string;
  sectionId: string;
  title: string;
  subjectId: string;
  dueDate: string;
  completed: boolean;
  createdAt?: number;
}

export interface StudyLog {
  id: string;
  subjectId: string;
  mode: 'stopwatch' | 'countdown';
  durationSec: number;
  dateKey: string;
  createdAt: number;
}
