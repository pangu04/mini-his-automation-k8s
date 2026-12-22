package com.minihis.dto;

import jakarta.validation.constraints.Size;

public record CompleteAppointmentRequest(
        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String notes
) {
}
