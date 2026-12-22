package com.minihis.service;

import com.minihis.dto.PatientRequest;
import com.minihis.dto.PatientResponse;
import com.minihis.entity.AppointmentStatus;
import com.minihis.entity.Gender;
import com.minihis.entity.Patient;
import com.minihis.exception.ConflictException;
import com.minihis.exception.ResourceNotFoundException;
import com.minihis.repository.AppointmentRepository;
import com.minihis.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PatientServiceTest {

    @Mock
    private PatientRepository patientRepository;

    @Mock
    private AppointmentRepository appointmentRepository;

    @InjectMocks
    private PatientService patientService;

    @Test
    void createPatient_shouldGenerateCodeAndSave() {
        Patient latest = new Patient();
        latest.setId(3L);
        when(patientRepository.findTopByOrderByIdDesc()).thenReturn(Optional.of(latest));
        when(patientRepository.save(any(Patient.class))).thenAnswer(inv -> {
            Patient p = inv.getArgument(0);
            p.setId(4L);
            return p;
        });

        PatientRequest request = new PatientRequest(
                "Nguyễn Văn Bình",
                LocalDate.of(1995, 3, 15),
                Gender.MALE,
                "0909111222",
                "Hà Nội"
        );

        PatientResponse result = patientService.create(request);

        assertThat(result.patientCode()).isEqualTo("BN0004");
        assertThat(result.fullName()).isEqualTo("Nguyễn Văn Bình");
        verify(patientRepository).save(any(Patient.class));
    }

    @Test
    void findById_whenNotFound_shouldThrowResourceNotFoundException() {
        when(patientRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> patientService.findById(999L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("999");
    }

    @Test
    void deletePatient_whenHasPendingAppointment_shouldThrowConflictException() {
        Patient existing = new Patient();
        existing.setId(1L);
        when(patientRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(appointmentRepository.existsByPatientIdAndStatus(1L, AppointmentStatus.PENDING)).thenReturn(true);

        assertThatThrownBy(() -> patientService.delete(1L))
                .isInstanceOf(ConflictException.class);

        verify(patientRepository, never()).delete(any());
    }

    @Test
    void findAll_withSearchKeyword_shouldCallSearchRepository() {
        Patient p = new Patient();
        p.setId(1L);
        p.setPatientCode("BN0001");
        p.setFullName("Lê Văn An");
        when(patientRepository.search("An")).thenReturn(List.of(p));

        List<PatientResponse> results = patientService.findAll("  An  ");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).patientCode()).isEqualTo("BN0001");
        verify(patientRepository).search("An");
        verify(patientRepository, never()).findAllByOrderByIdDesc();
    }
}
