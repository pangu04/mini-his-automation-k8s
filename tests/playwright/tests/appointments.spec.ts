import { expect, test } from '@playwright/test';
import { AppointmentsPage } from '../pages/AppointmentsPage';
import { LoginPage } from '../pages/LoginPage';
import { PatientsPage } from '../pages/PatientsPage';

test.describe('Appointments Cross-Role E2E Workflow', () => {
  test('receptionist books appointment and doctor completes it with diagnosis notes', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const patientsPage = new PatientsPage(page);
    const appointmentsPage = new AppointmentsPage(page);

    const patientName = `PW E2E ${Date.now()}`;
    const reason = 'Đau họng và ho khan 3 ngày';
    const diagnosis = 'Viêm họng cấp, uống thuốc theo đơn 5 ngày';

    // 1. Lễ tân tạo bệnh nhân mới & đặt lịch khám
    await loginPage.loginAsReceptionist();
    const patientCode = await patientsPage.createPatient({
      fullName: patientName,
      dateOfBirth: '1997-03-11',
      gender: 'MALE',
      phone: '0933445566',
      address: 'TP.HCM',
    });

    await appointmentsPage.goto();
    await appointmentsPage.bookAppointmentForPatient(patientCode, reason);

    const pendingRow = await appointmentsPage.getRowByPatientCode(patientCode);
    await expect(pendingRow).toContainText('Chờ khám');
    await expect(pendingRow).toContainText(reason);

    // 2. Đăng xuất & đăng nhập bằng vai trò Bác sĩ
    await loginPage.logout();
    await loginPage.loginAsDoctor();

    await appointmentsPage.goto();
    await appointmentsPage.filterByStatus('PENDING');
    await appointmentsPage.completeAppointmentByPatientCode(patientCode, diagnosis);

    // 3. Kiểm tra trạng thái cập nhật ở tab Đã khám
    await appointmentsPage.filterByStatus('COMPLETED');
    const completedRow = await appointmentsPage.getRowByPatientCode(patientCode);
    await expect(completedRow).toContainText('Đã khám');
    await expect(completedRow).toContainText(diagnosis);

    // 4. Dọn dữ liệu test (Lễ tân xóa bệnh nhân đã hoàn thành khám)
    await loginPage.logout();
    await loginPage.loginAsReceptionist();
    await patientsPage.search(patientCode);
    await patientsPage.deletePatient(patientCode);
  });
});
