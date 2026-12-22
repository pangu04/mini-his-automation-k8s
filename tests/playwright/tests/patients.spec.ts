import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { PatientsPage } from '../pages/PatientsPage';

test.describe('Patients Management (CRUD & Search)', () => {
  test('receptionist can create, search, edit, and delete a patient', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const patientsPage = new PatientsPage(page);

    await loginPage.loginAsReceptionist();

    const uniqueName = `PW Bệnh Nhân ${Date.now()}`;
    const patientCode = await patientsPage.createPatient({
      fullName: uniqueName,
      dateOfBirth: '1994-08-20',
      gender: 'FEMALE',
      phone: '0907654321',
      address: 'Quận 7, TP.HCM',
    });

    await patientsPage.search(patientCode);
    const row = page.getByTestId(`patient-row-${patientCode}`);
    await expect(row).toBeVisible();
    await expect(row).toContainText(uniqueName);

    const updatedName = `${uniqueName} Updated`;
    await patientsPage.editPatient(patientCode, {
      fullName: updatedName,
      dateOfBirth: '1994-08-20',
      gender: 'FEMALE',
      phone: '0919998887',
      address: 'Quận Bình Thạnh, TP.HCM',
    });
    await expect(row).toContainText(updatedName);
    await expect(row).toContainText('0919998887');

    await patientsPage.deletePatient(patientCode);
  });

  test('invalid phone number displays validation error in modal', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const patientsPage = new PatientsPage(page);

    await loginPage.loginAsReceptionist();
    await patientsPage.addButton.click();

    await page.getByTestId('patient-fullname-input').fill('PW Validation Test');
    await page.getByTestId('patient-dob-input').fill('1992-01-10');
    await page.getByTestId('patient-phone-input').fill('123');
    await page.getByTestId('patient-save-button').click();

    await expect(patientsPage.formErrorAlert).toBeVisible();
    await expect(patientsPage.formErrorAlert).toContainText('Số điện thoại không hợp lệ');
  });
});
