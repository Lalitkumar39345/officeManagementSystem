import { Request } from 'express';
import { RowDataPacket } from 'mysql2/promise';

export type UserRole = 'admin' | 'manager' | 'employee';
export type AttendanceStatus = 'present' | 'absent' | 'half-day' | 'late';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type TaskStatus = 'pending' | 'in-progress' | 'completed';

export interface IUser {
  id: number;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  department: string;
  created_at: string;
}

export interface IUserRow extends IUser, RowDataPacket {}

export interface IAttendance {
  id: number;
  user_id: number;
  date: string;
  punch_in: string | null;
  punch_out: string | null;
  status: AttendanceStatus;
}

export interface IAttendanceRow extends IAttendance, RowDataPacket {
  user_name?: string;
  user_email?: string;
  department?: string;
}

export interface ILeave {
  id: number;
  user_id: number;
  reason: string;
  start_date: string;
  end_date: string;
  status: LeaveStatus;
  created_at: string;
}

export interface ILeaveRow extends ILeave, RowDataPacket {
  user_name?: string;
  user_email?: string;
  department?: string;
}

export interface ITask {
  id: number;
  assigned_to: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string;
  created_at: string;
}

export interface ITaskRow extends ITask, RowDataPacket {
  assignee_name?: string;
  assignee_email?: string;
  department?: string;
}

export interface IAuthPayload {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: IAuthPayload;
}

export interface IMessage {
  id: number;
  sender_id: number;
  receiver_id: number;
  message: string;
  is_read: boolean | number;
  created_at: string;
}

export interface IMessageRow extends IMessage, RowDataPacket {
  sender_name?: string;
  sender_role?: UserRole;
  sender_department?: string;
  receiver_name?: string;
  receiver_role?: UserRole;
  receiver_department?: string;
}

export interface IConversationUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  last_message?: string;
  last_message_time?: string;
  unread_count?: number;
}

export type NotificationType = 'task' | 'leave' | 'attendance' | 'message' | 'system';

export interface INotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: NotificationType;
  link: string | null;
  is_read: boolean | number;
  created_at: string;
}

export interface INotificationRow extends INotification, RowDataPacket {}

export type ClientStatus = 'active' | 'inactive' | 'lead';
export type ProjectStatus = 'planning' | 'in-progress' | 'review' | 'completed' | 'on-hold';

export interface IClient {
  id: number;
  name: string;
  company: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  contract_value: number;
  status: ClientStatus;
  notes?: string | null;
  created_at: string;
}

export interface IClientRow extends IClient, RowDataPacket {}

export interface IProject {
  id: number;
  client_id: number;
  manager_id?: number | null;
  name: string;
  domain: string;
  description?: string | null;
  status: ProjectStatus;
  start_date?: string | null;
  deadline?: string | null;
  created_at: string;
}

export interface IProjectRow extends IProject, RowDataPacket {
  client_name?: string;
  client_company?: string;
  manager_name?: string;
  manager_email?: string;
}

export interface IProjectAssignment {
  id: number;
  project_id: number;
  user_id: number;
  assigned_by: number;
  role_in_project?: string;
  notes?: string | null;
  assigned_at: string;
}

export interface IProjectAssignmentRow extends IProjectAssignment, RowDataPacket {
  employee_name?: string;
  employee_email?: string;
  employee_department?: string;
  assigned_by_name?: string;
  project_name?: string;
  project_domain?: string;
}

export type AnnouncementTarget = 'all' | 'employee' | 'manager';
export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface IAnnouncement {
  id: number;
  sender_id: number;
  title: string;
  message: string;
  target_role: AnnouncementTarget;
  priority: AnnouncementPriority;
  created_at: string;
}

export interface IAnnouncementRow extends IAnnouncement, RowDataPacket {
  sender_name?: string;
  sender_email?: string;
}
