import type {
  Appointment,
  AppointmentPayload,
  AppointmentStatus,
  LoginResponse,
  Patient,
  PatientPayload,
  User,
} from './types';

const TOKEN_KEY = 'mini_his_token';
const USER_KEY = 'mini_his_user';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function saveAuth(token: string, user: User): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = data?.message || `Yêu cầu thất bại (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  me: () => request<User>('/auth/me'),

  getDoctors: () => request<User[]>('/doctors'),

  getPatients: (search?: string) => {
    const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return request<Patient[]>(`/patients${query}`);
  },

  createPatient: (payload: PatientPayload) =>
    request<Patient>('/patients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePatient: (id: number, payload: PatientPayload) =>
    request<Patient>(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deletePatient: (id: number) =>
    request<void>(`/patients/${id}`, {
      method: 'DELETE',
    }),

  getAppointments: (status?: AppointmentStatus | 'ALL') => {
    const query = status && status !== 'ALL' ? `?status=${status}` : '';
    return request<Appointment[]>(`/appointments${query}`);
  },

  createAppointment: (payload: AppointmentPayload) =>
    request<Appointment>('/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  completeAppointment: (id: number, notes: string) =>
    request<Appointment>(`/appointments/${id}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    }),

  cancelAppointment: (id: number) =>
    request<Appointment>(`/appointments/${id}/cancel`, {
      method: 'PATCH',
    }),
};
