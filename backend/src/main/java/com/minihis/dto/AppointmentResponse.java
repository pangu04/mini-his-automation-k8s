package com.minihis.dto;

import com.minihis.entity.Appointment;
import com.minihis.entity.AppointmentStatus;

import java.time.Instant;
import java.time.LocalDateTime;

public record AppointmentResponse(
        Long id,
        Long patientId,
        String patientCode,
        String patientName,
        Long doctorId,
        String doctorName,
        LocalDateTime scheduledAt,
        String reason,
        AppointmentStatus status,
        String notes,
        Instant createdAt
) {
    public static AppointmentResponse from(Appointment a) {
        return new AppointmentResponse(
                a.getId(),
                a.getPatient().getId(),
                a.getPatient().getPatientCode(),
                a.getPatient().getFullName(),
                a.getDoctor().getId(),
                a.getDoctor().getFullName(),
                a.getScheduledAt(),
                a.getReason(),
                a.getStatus(),
                a.getNotes(),
                a.getCreatedAt()
        );
    }
}
