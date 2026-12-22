import { expect, type Locator, type Page } from '@playwright/test';

export class AppointmentsPage {
  readonly page: Page;
  readonly addButton: Locator;
  readonly table: Locator;
  readonly successAlert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addButton = page.getByTestId('add-appointment-button');
    this.table = page.getByTestId('appointments-table');
    this.successAlert = page.getByTestId('appointments-success');
  }

  async goto(): Promise<void> {
    await this.page.getByTestId('nav-appointments').click();
    await expect(this.page).toHaveURL(/\/appointments/);
    await expect(this.table).toBeVisible();
  }

  async bookAppointmentForPatient(patientCode: string, reason: string): Promise<void> {
    await this.addButton.click();
    const patientSelect = this.page.getByTestId('appointment-patient-select');
    const optionValue = await patientSelect
      .locator('option', { hasText: patientCode })
      .first()
      .getAttribute('value');

    if (!optionValue) {
      throw new Error(`Không tìm thấy bệnh nhân ${patientCode} trong danh sách chọn`);
    }

    await patientSelect.selectOption(optionValue);
    await this.page.getByTestId('appointment-reason-input').fill(reason);
    await this.page.getByTestId('appointment-save-button').click();
    await expect(this.successAlert).toContainText('thành công');
  }

  async completeAppointmentByPatientCode(patientCode: string, notes: string): Promise<void> {
    const row = this.table.locator('tbody tr', { hasText: patientCode }).first();
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Hoàn thành' }).click();
    await this.page.getByTestId('appointment-notes-input').fill(notes);
    await this.page.getByTestId('appointment-complete-confirm').click();
    await expect(this.successAlert).toContainText('hoàn thành');
  }

  async getRowByPatientCode(patientCode: string): Promise<Locator> {
    return this.table.locator('tbody tr', { hasText: patientCode }).first();
  }

  async filterByStatus(status: 'ALL' | 'PENDING' | 'COMPLETED' | 'CANCELLED'): Promise<void> {
    await this.page.getByTestId(`filter-status-${status}`).click();
  }
}
