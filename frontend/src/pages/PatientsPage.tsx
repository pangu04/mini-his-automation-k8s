import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { useAuth } from '../AuthContext';
import type { Gender, Patient, PatientPayload } from '../types';

const EMPTY_FORM: PatientPayload = {
  fullName: '',
  dateOfBirth: '1995-01-01',
  gender: 'MALE',
  phone: '',
  address: '',
};

const GENDER_LABEL: Record<Gender, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

export function PatientsPage() {
  const { user } = useAuth();
  const isReceptionist = user?.role === 'RECEPTIONIST';

  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientPayload>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadPatients = useCallback(async (keyword?: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getPatients(keyword);
      setPatients(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không tải được danh sách bệnh nhân');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    loadPatients(search);
  };

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditing(patient);
    setForm({
      fullName: patient.fullName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      phone: patient.phone,
      address: patient.address || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccess('');
    setSaving(true);
    try {
      if (editing) {
        await api.updatePatient(editing.id, form);
        setSuccess(`Đã cập nhật bệnh nhân ${editing.patientCode}`);
      } else {
        const created = await api.createPatient(form);
        setSuccess(`Đã thêm bệnh nhân ${created.patientCode}`);
      }
      setModalOpen(false);
      await loadPatients(search);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Lưu thông tin thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (patient: Patient) => {
    setError('');
    setSuccess('');
    try {
      await api.deletePatient(patient.id);
      setSuccess(`Đã xóa bệnh nhân ${patient.patientCode}`);
      await loadPatients(search);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Xóa bệnh nhân thất bại');
    }
  };

  return (
    <section>
      <div className="page-header">
        <h2>Quản lý Bệnh nhân</h2>
        {isReceptionist && (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="add-patient-button"
            onClick={openCreateModal}
          >
            + Thêm bệnh nhân
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error" role="alert" data-testid="patients-error">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status" data-testid="patients-success">
          {success}
        </div>
      )}

      <div className="card">
        <form className="toolbar" onSubmit={handleSearch}>
          <input
            type="text"
            className="search-input"
            data-testid="patient-search-input"
            placeholder="Tìm theo tên, SĐT hoặc mã BN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary" data-testid="patient-search-button">
            Tìm kiếm
          </button>
          {search && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearch('');
                loadPatients('');
              }}
            >
              Xóa lọc
            </button>
          )}
        </form>

        <div className="table-wrap">
          <table data-testid="patients-table">
            <thead>
              <tr>
                <th>Mã BN</th>
                <th>Họ tên</th>
                <th>Ngày sinh</th>
                <th>Giới tính</th>
                <th>Số điện thoại</th>
                <th>Địa chỉ</th>
                {isReceptionist && <th>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isReceptionist ? 7 : 6} className="empty-state">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={isReceptionist ? 7 : 6} className="empty-state">
                    Không có bệnh nhân phù hợp
                  </td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.id} data-testid={`patient-row-${p.patientCode}`}>
                    <td>
                      <span className="code-pill">{p.patientCode}</span>
                    </td>
                    <td>{p.fullName}</td>
                    <td>{p.dateOfBirth}</td>
                    <td>{GENDER_LABEL[p.gender]}</td>
                    <td>{p.phone}</td>
                    <td>{p.address || '—'}</td>
                    {isReceptionist && (
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            data-testid={`edit-patient-${p.patientCode}`}
                            onClick={() => openEditModal(p)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            data-testid={`delete-patient-${p.patientCode}`}
                            onClick={() => handleDelete(p)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="patient-modal-title">
          <div className="modal">
            <h3 id="patient-modal-title">
              {editing ? `Sửa bệnh nhân ${editing.patientCode}` : 'Thêm bệnh nhân mới'}
            </h3>

            {formError && (
              <div className="alert alert-error" role="alert" data-testid="patient-form-error">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label htmlFor="patient-fullName">Họ tên</label>
                <input
                  id="patient-fullName"
                  data-testid="patient-fullname-input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
              </div>

              <div className="row-2">
                <div className="form-group">
                  <label htmlFor="patient-dob">Ngày sinh</label>
                  <input
                    id="patient-dob"
                    data-testid="patient-dob-input"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="patient-gender">Giới tính</label>
                  <select
                    id="patient-gender"
                    data-testid="patient-gender-select"
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                  >
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="patient-phone">Số điện thoại</label>
                <input
                  id="patient-phone"
                  data-testid="patient-phone-input"
                  placeholder="Ví dụ: 0901234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="patient-address">Địa chỉ</label>
                <input
                  id="patient-address"
                  data-testid="patient-address-input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  data-testid="patient-save-button"
                  disabled={saving}
                >
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
