package com.minihis.service;

import com.minihis.dto.LoginRequest;
import com.minihis.dto.LoginResponse;
import com.minihis.dto.UserResponse;
import com.minihis.entity.Role;
import com.minihis.entity.User;
import com.minihis.exception.ResourceNotFoundException;
import com.minihis.repository.UserRepository;
import com.minihis.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Sai tên đăng nhập hoặc mật khẩu"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Sai tên đăng nhập hoặc mật khẩu");
        }

        String token = jwtService.generateToken(user.getUsername(), user.getRole());
        return new LoginResponse(token, UserResponse.from(user));
    }

    public UserResponse getCurrentUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + username));
        return UserResponse.from(user);
    }

    public List<UserResponse> findDoctors() {
        return userRepository.findByRoleOrderByFullNameAsc(Role.DOCTOR).stream()
                .map(UserResponse::from)
                .toList();
    }
}
