package com.minihis.service;

import com.minihis.dto.AppointmentRequest;
import com.minihis.dto.AppointmentResponse;
import com.minihis.dto.CompleteAppointmentRequest;
import com.minihis.entity.*;
import com.minihis.exception.ConflictException;
import com.minihis.repository.AppointmentRepository;
import com.minihis.repository.PatientRepository;
import com.minihis.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PatientRepository patientRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AppointmentService appointmentService;

    @Test
    void complete_whenPending_shouldSetCompletedAndNotes() {
        Appointment appointment = buildAppointment(10L, AppointmentStatus.PENDING);
        when(appointmentRepository.findById(10L)).thenReturn(Optional.of(appointment));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponse response = appointmentService.complete(10L, new CompleteAppointmentRequest("Đã kê đơn"));

        assertThat(response.status()).isEqualTo(AppointmentStatus.COMPLETED);
        assertThat(response.notes()).isEqualTo("Đã kê đơn");
    }

    @Test
    void complete_whenAlreadyCompleted_shouldThrowConflictException() {
        Appointment appointment = buildAppointment(11L, AppointmentStatus.COMPLETED);
        when(appointmentRepository.findById(11L)).thenReturn(Optional.of(appointment));

        assertThatThrownBy(() -> appointmentService.complete(11L, new CompleteAppointmentRequest("Ghi chú mới")))
                .isInstanceOf(ConflictException.class);

        verify(appointmentRepository, never()).save(any());
    }

    @Test
    void cancel_whenAlreadyCancelled_shouldThrowConflictException() {
        Appointment appointment = buildAppointment(12L, AppointmentStatus.CANCELLED);
        when(appointmentRepository.findById(12L)).thenReturn(Optional.of(appointment));

        assertThatThrownBy(() -> appointmentService.cancel(12L))
                .isInstanceOf(ConflictException.class);

        verify(appointmentRepository, never()).save(any());
    }

    @Test
    void create_whenTargetUserIsNotDoctor_shouldThrowIllegalArgumentException() {
        Patient patient = new Patient();
        patient.setId(1L);
        User receptionist = new User("receptionist", "hash", "Lan", Role.RECEPTIONIST);
        receptionist.setId(2L);

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(userRepository.findById(2L)).thenReturn(Optional.of(receptionist));

        AppointmentRequest request = new AppointmentRequest(
                1L, 2L, LocalDateTime.now().plusDays(1), "Khám tai mũi họng"
        );

        assertThatThrownBy(() -> appointmentService.create(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("bác sĩ");

        verify(appointmentRepository, never()).save(any());
    }

    private Appointment buildAppointment(Long id, AppointmentStatus status) {
        Patient patient = new Patient();
        patient.setId(1L);
        patient.setPatientCode("BN0001");
        patient.setFullName("Lê Văn An");

        User doctor = new User("doctor", "hash", "BS. Khoa", Role.DOCTOR);
        doctor.setId(2L);

        Appointment a = new Appointment();
        a.setId(id);
        a.setPatient(patient);
        a.setDoctor(doctor);
        a.setScheduledAt(LocalDateTime.now().plusDays(1));
        a.setReason("Khám định kỳ");
        a.setStatus(status);
        return a;
    }
}
