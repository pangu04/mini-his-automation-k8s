package com.minihis.service;

import com.minihis.dto.PatientRequest;
import com.minihis.dto.PatientResponse;
import com.minihis.entity.AppointmentStatus;
import com.minihis.entity.Patient;
import com.minihis.exception.ConflictException;
import com.minihis.exception.ResourceNotFoundException;
import com.minihis.repository.AppointmentRepository;
import com.minihis.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;

    public PatientService(PatientRepository patientRepository, AppointmentRepository appointmentRepository) {
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
    }

    public List<PatientResponse> findAll(String search) {
        List<Patient> patients = (search == null || search.isBlank())
                ? patientRepository.findAllByOrderByIdDesc()
                : patientRepository.search(search.trim());
        return patients.stream().map(PatientResponse::from).toList();
    }

    public PatientResponse findById(Long id) {
        return PatientResponse.from(getEntityOrThrow(id));
    }

    @Transactional
    public PatientResponse create(PatientRequest request) {
        Patient patient = new Patient();
        patient.setPatientCode(generateNextCode());
        applyRequest(patient, request);
        return PatientResponse.from(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse update(Long id, PatientRequest request) {
        Patient patient = getEntityOrThrow(id);
        applyRequest(patient, request);
        return PatientResponse.from(patientRepository.save(patient));
    }

    @Transactional
    public void delete(Long id) {
        Patient patient = getEntityOrThrow(id);
        if (appointmentRepository.existsByPatientIdAndStatus(id, AppointmentStatus.PENDING)) {
            throw new ConflictException("Không thể xóa bệnh nhân đang có lịch khám chờ xử lý");
        }
        appointmentRepository.deleteByPatientId(id);
        patientRepository.delete(patient);
    }

    private Patient getEntityOrThrow(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bệnh nhân với ID: " + id));
    }

    private void applyRequest(Patient patient, PatientRequest request) {
        patient.setFullName(request.fullName().trim());
        patient.setDateOfBirth(request.dateOfBirth());
        patient.setGender(request.gender());
        patient.setPhone(request.phone().trim());
        patient.setAddress(request.address() == null ? "" : request.address().trim());
    }

    private String generateNextCode() {
        long nextNumber = patientRepository.findTopByOrderByIdDesc()
                .map(p -> p.getId() + 1)
                .orElse(1L);
        return String.format("BN%04d", nextNumber);
    }
}
