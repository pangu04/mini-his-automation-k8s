package com.minihis.dto;

public record LoginResponse(
        String token,
        UserResponse user
) {
}
