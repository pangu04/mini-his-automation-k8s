package com.minihis.repository;

import com.minihis.entity.Appointment;
import com.minihis.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    @Query("""
            SELECT a FROM Appointment a
            JOIN FETCH a.patient
            JOIN FETCH a.doctor
            ORDER BY a.scheduledAt DESC
            """)
    List<Appointment> findAllWithDetails();

    @Query("""
            SELECT a FROM Appointment a
            JOIN FETCH a.patient
            JOIN FETCH a.doctor
            WHERE a.status = :status
            ORDER BY a.scheduledAt DESC
            """)
    List<Appointment> findByStatusWithDetails(@Param("status") AppointmentStatus status);

    boolean existsByPatientIdAndStatus(Long patientId, AppointmentStatus status);

    void deleteByPatientId(Long patientId);
}
