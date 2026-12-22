import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { useAuth } from '../AuthContext';
import type { Appointment, AppointmentStatus, Patient, User } from '../types';

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING: 'Chờ khám',
  COMPLETED: 'Đã khám',
  CANCELLED: 'Đã hủy',
};

const STATUS_CLASS: Record<AppointmentStatus, string> = {
  PENDING: 'badge badge-pending',
  COMPLETED: 'badge badge-completed',
  CANCELLED: 'badge badge-cancelled',
};

function defaultDateTime(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

function formatDateTime(value: string): string {
  return value.replace('T', ' ').slice(0, 16);
}

export function AppointmentsPage() {
  const { user } = useAuth();
  const isReceptionist = user?.role === 'RECEPTIONIST';
  const isDoctor = user?.role === 'DOCTOR';

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal tạo lịch khám (Lễ tân)
  const [createOpen, setCreateOpen] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [scheduledAt, setScheduledAt] = useState(defaultDateTime());
  const [reason, setReason] = useState('');
  const [createError, setCreateError] = useState('');

  // Modal hoàn thành khám (Bác sĩ)
  const [completing, setCompleting] = useState<Appointment | null>(null);
  const [notes, setNotes] = useState('');
  const [completeError, setCompleteError] = useState('');

  const loadAppointments = useCallback(async (status: AppointmentStatus | 'ALL') => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAppointments(status);
      setAppointments(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được danh sách lịch khám');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments(statusFilter);
  }, [loadAppointments, statusFilter]);

  const openCreateModal = async () => {
    setCreateError('');
    setReason('');
    setScheduledAt(defaultDateTime());
    try {
      const [pList, dList] = await Promise.all([api.getPatients(), api.getDoctors()]);
      setPatients(pList);
      setDoctors(dList);
      setPatientId(pList[0] ? String(pList[0].id) : '');
      setDoctorId(dList[0] ? String(dList[0].id) : '');
      setCreateOpen(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được dữ liệu đặt lịch');
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setSuccess('');
    try {
      await api.createAppointment({
        patientId: Number(patientId),
        doctorId: Number(doctorId),
        scheduledAt: scheduledAt.length === 16 ? `${scheduledAt}:00` : scheduledAt,
        reason,
      });
      setCreateOpen(false);
      setSuccess('Đã đặt lịch khám thành công');
      await loadAppointments(statusFilter);
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Đặt lịch thất bại');
    }
  };

  const handleCompleteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!completing) return;
    setCompleteError('');
    setSuccess('');
    try {
      await api.completeAppointment(completing.id, notes);
      setCompleting(null);
      setNotes('');
      setSuccess('Đã hoàn thành ca khám');
      await loadAppointments(statusFilter);
    } catch (err) {
      setCompleteError(err instanceof ApiError ? err.message : 'Không thể hoàn thành lịch khám');
    }
  };

  const handleCancel = async (appointment: Appointment) => {
    setError('');
    setSuccess('');
    try {
      await api.cancelAppointment(appointment.id);
      setSuccess('Đã hủy lịch khám');
      await loadAppointments(statusFilter);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể hủy lịch khám');
    }
  };

  return (
    <section>
      <div className="page-header">
        <h2>Quản lý Lịch khám</h2>
        {isReceptionist && (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="add-appointment-button"
            onClick={openCreateModal}
          >
            + Đặt lịch khám
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error" role="alert" data-testid="appointments-error">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status" data-testid="appointments-success">
          {success}
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="filter-tabs" role="tablist" aria-label="Lọc trạng thái">
            {(['ALL', 'PENDING', 'COMPLETED', 'CANCELLED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                data-testid={`filter-status-${st}`}
                className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? 'Tất cả' : STATUS_LABEL[st]}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table data-testid="appointments-table">
            <thead>
              <tr>
                <th>Bệnh nhân</th>
                <th>Bác sĩ</th>
                <th>Thời gian</th>
                <th>Lý do khám</th>
                <th>Trạng thái</th>
                <th>Ghi chú</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Chưa có lịch khám nào
                  </td>
                </tr>
              ) : (
                appointments.map((a) => (
                  <tr key={a.id} data-testid={`appointment-row-${a.id}`}>
                    <td>
                      <div>{a.patientName}</div>
                      <span className="code-pill">{a.patientCode}</span>
                    </td>
                    <td>{a.doctorName}</td>
                    <td>{formatDateTime(a.scheduledAt)}</td>
                    <td>{a.reason}</td>
                    <td>
                      <span className={STATUS_CLASS[a.status]} data-testid={`appointment-status-${a.id}`}>
                        {STATUS_LABEL[a.status]}
                      </span>
                    </td>
                    <td>{a.notes || '—'}</td>
                    <td>
                      {a.status === 'PENDING' ? (
                        <div className="actions-cell">
                          {isDoctor && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              data-testid={`complete-appointment-${a.id}`}
                              onClick={() => {
                                setCompleting(a);
                                setNotes('');
                                setCompleteError('');
                              }}
                            >
                              Hoàn thành
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            data-testid={`cancel-appointment-${a.id}`}
                            onClick={() => handleCancel(a)}
                          >
                            Hủy lịch
                          </button>
                        </div>
                      ) : (
                        <span className="subtitle">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="appt-create-title">
          <div className="modal">
            <h3 id="appt-create-title">Đặt lịch khám mới</h3>
            {createError && (
              <div className="alert alert-error" role="alert">
                {createError}
              </div>
            )}
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label htmlFor="appt-patient">Bệnh nhân</label>
                <select
                  id="appt-patient"
                  data-testid="appointment-patient-select"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.patientCode} — {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="appt-doctor">Bác sĩ phụ trách</label>
                <select
                  id="appt-doctor"
                  data-testid="appointment-doctor-select"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="appt-time">Thời gian khám</label>
                <input
                  id="appt-time"
                  data-testid="appointment-time-input"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="appt-reason">Lý do khám</label>
                <textarea
                  id="appt-reason"
                  data-testid="appointment-reason-input"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Mô tả ngắn triệu chứng / lý do khám"
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" data-testid="appointment-save-button">
                  Xác nhận đặt lịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {completing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="appt-complete-title">
          <div className="modal">
            <h3 id="appt-complete-title">Hoàn thành khám: {completing.patientName}</h3>
            {completeError && (
              <div className="alert alert-error" role="alert">
                {completeError}
              </div>
            )}
            <form onSubmit={handleCompleteSubmit}>
              <div className="form-group">
                <label htmlFor="appt-notes">Ghi chú chẩn đoán</label>
                <textarea
                  id="appt-notes"
                  data-testid="appointment-notes-input"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Nhập kết quả khám / hướng điều trị"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setCompleting(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-success" data-testid="appointment-complete-confirm">
                  Lưu kết quả khám
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
