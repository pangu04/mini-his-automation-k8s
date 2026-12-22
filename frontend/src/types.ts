export type Role = 'RECEPTIONIST' | 'DOCTOR';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type AppointmentStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Patient {
  id: number;
  patientCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  address: string;
  createdAt: string;
}

export interface PatientPayload {
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  address: string;
}

export interface Appointment {
  id: number;
  patientId: number;
  patientCode: string;
  patientName: string;
  doctorId: number;
  doctorName: string;
  scheduledAt: string;
  reason: string;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
}

export interface AppointmentPayload {
  patientId: number;
  doctorId: number;
  scheduledAt: string;
  reason: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
}
