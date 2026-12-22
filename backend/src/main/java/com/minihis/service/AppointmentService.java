package com.minihis.service;

import com.minihis.dto.AppointmentRequest;
import com.minihis.dto.AppointmentResponse;
import com.minihis.dto.CompleteAppointmentRequest;
import com.minihis.entity.Appointment;
import com.minihis.entity.AppointmentStatus;
import com.minihis.entity.Patient;
import com.minihis.entity.Role;
import com.minihis.entity.User;
import com.minihis.exception.ConflictException;
import com.minihis.exception.ResourceNotFoundException;
import com.minihis.repository.AppointmentRepository;
import com.minihis.repository.PatientRepository;
import com.minihis.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            UserRepository userRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
    }

    public List<AppointmentResponse> findAll(AppointmentStatus status) {
        List<Appointment> items = (status == null)
                ? appointmentRepository.findAllWithDetails()
                : appointmentRepository.findByStatusWithDetails(status);
        return items.stream().map(AppointmentResponse::from).toList();
    }

    @Transactional
    public AppointmentResponse create(AppointmentRequest request) {
        Patient patient = patientRepository.findById(request.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bệnh nhân với ID: " + request.patientId()));

        User doctor = userRepository.findById(request.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bác sĩ với ID: " + request.doctorId()));

        if (doctor.getRole() != Role.DOCTOR) {
            throw new IllegalArgumentException("Người dùng được chọn không phải bác sĩ");
        }

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setScheduledAt(request.scheduledAt());
        appointment.setReason(request.reason().trim());
        appointment.setStatus(AppointmentStatus.PENDING);

        return AppointmentResponse.from(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponse complete(Long id, CompleteAppointmentRequest request) {
        Appointment appointment = getEntityOrThrow(id);
        ensurePending(appointment, "hoàn thành");
        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointment.setNotes(request == null || request.notes() == null ? "" : request.notes().trim());
        return AppointmentResponse.from(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponse cancel(Long id) {
        Appointment appointment = getEntityOrThrow(id);
        ensurePending(appointment, "hủy");
        appointment.setStatus(AppointmentStatus.CANCELLED);
        return AppointmentResponse.from(appointmentRepository.save(appointment));
    }

    private Appointment getEntityOrThrow(Long id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch khám với ID: " + id));
    }

    private void ensurePending(Appointment appointment, String action) {
        if (appointment.getStatus() != AppointmentStatus.PENDING) {
            throw new ConflictException(
                    "Chỉ có thể " + action + " lịch khám ở trạng thái PENDING (hiện tại: " + appointment.getStatus() + ")"
            );
        }
    }
}
