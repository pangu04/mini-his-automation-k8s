package com.minihis.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record AppointmentRequest(
        @NotNull(message = "Vui lòng chọn bệnh nhân")
        Long patientId,

        @NotNull(message = "Vui lòng chọn bác sĩ")
        Long doctorId,

        @NotNull(message = "Vui lòng chọn thời gian khám")
        LocalDateTime scheduledAt,

        @NotBlank(message = "Lý do khám không được để trống")
        @Size(max = 300, message = "Lý do khám tối đa 300 ký tự")
        String reason
) {
}
