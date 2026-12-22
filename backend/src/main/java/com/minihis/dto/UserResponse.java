package com.minihis.dto;

import com.minihis.entity.Role;
import com.minihis.entity.User;

public record UserResponse(
        Long id,
        String username,
        String fullName,
        Role role
) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getUsername(), user.getFullName(), user.getRole());
    }
}
