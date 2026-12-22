package com.minihis.repository;

import com.minihis.entity.Role;
import com.minihis.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);

    List<User> findByRoleOrderByFullNameAsc(Role role);

    boolean existsByUsername(String username);
}
