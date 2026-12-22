package com.minihis.dto;

import com.minihis.entity.Gender;
import com.minihis.entity.Patient;

import java.time.Instant;
import java.time.LocalDate;

public record PatientResponse(
        Long id,
        String patientCode,
        String fullName,
        LocalDate dateOfBirth,
        Gender gender,
        String phone,
        String address,
        Instant createdAt
) {
    public static PatientResponse from(Patient p) {
        return new PatientResponse(
                p.getId(),
                p.getPatientCode(),
                p.getFullName(),
                p.getDateOfBirth(),
                p.getGender(),
                p.getPhone(),
                p.getAddress(),
                p.getCreatedAt()
        );
    }
}
