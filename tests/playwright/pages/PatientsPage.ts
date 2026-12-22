import { expect, type Locator, type Page } from '@playwright/test';

export interface PatientFormData {
  fullName: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  phone: string;
  address: string;
}

export class PatientsPage {
  readonly page: Page;
  readonly addButton: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly table: Locator;
  readonly successAlert: Locator;
  readonly formErrorAlert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addButton = page.getByTestId('add-patient-button');
    this.searchInput = page.getByTestId('patient-search-input');
    this.searchButton = page.getByTestId('patient-search-button');
    this.table = page.getByTestId('patients-table');
    this.successAlert = page.getByTestId('patients-success');
    this.formErrorAlert = page.getByTestId('patient-form-error');
  }

  async goto(): Promise<void> {
    await this.page.getByTestId('nav-patients').click();
    await expect(this.page).toHaveURL(/\/patients/);
    await expect(this.table).toBeVisible();
  }

  async createPatient(data: PatientFormData): Promise<string> {
    await this.addButton.click();
    await this.fillForm(data);
    await this.page.getByTestId('patient-save-button').click();
    await expect(this.successAlert).toBeVisible();
    const message = (await this.successAlert.textContent()) || '';
    const match = message.match(/BN\d{4}/);
    if (!match) {
      throw new Error(`Không trích được mã bệnh nhân từ thông báo: ${message}`);
    }
    return match[0];
  }

  async editPatient(patientCode: string, data: PatientFormData): Promise<void> {
    await this.page.getByTestId(`edit-patient-${patientCode}`).click();
    await this.fillForm(data);
    await this.page.getByTestId('patient-save-button').click();
    await expect(this.successAlert).toContainText(patientCode);
  }

  async deletePatient(patientCode: string): Promise<void> {
    await this.page.getByTestId(`delete-patient-${patientCode}`).click();
    await expect(this.successAlert).toContainText(patientCode);
    await expect(this.page.getByTestId(`patient-row-${patientCode}`)).toHaveCount(0);
  }

  async search(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword);
    await this.searchButton.click();
  }

  private async fillForm(data: PatientFormData): Promise<void> {
    await this.page.getByTestId('patient-fullname-input').fill(data.fullName);
    await this.page.getByTestId('patient-dob-input').fill(data.dateOfBirth);
    await this.page.getByTestId('patient-gender-select').selectOption(data.gender);
    await this.page.getByTestId('patient-phone-input').fill(data.phone);
    await this.page.getByTestId('patient-address-input').fill(data.address);
  }
}
