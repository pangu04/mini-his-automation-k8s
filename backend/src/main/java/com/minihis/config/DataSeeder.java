package com.minihis.config;

import com.minihis.entity.*;
import com.minihis.repository.AppointmentRepository;
import com.minihis.repository.PatientRepository;
import com.minihis.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
public class DataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            PatientRepository patientRepository,
            AppointmentRepository appointmentRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        // Idempotent: chỉ seed khi DB còn trống
        if (userRepository.count() == 0) {
            userRepository.save(new User(
                    "receptionist",
                    passwordEncoder.encode("Recep@123"),
                    "Nguyễn Thị Lan",
                    Role.RECEPTIONIST
            ));
            userRepository.save(new User(
                    "doctor",
                    passwordEncoder.encode("Doctor@123"),
                    "BS. Trần Minh Khoa",
                    Role.DOCTOR
            ));
        }

        if (patientRepository.count() == 0) {
            Patient p1 = createPatient("BN0001", "Lê Văn An", LocalDate.of(1990, 5, 12), Gender.MALE, "0901234567", "Quận 1, TP.HCM");
            Patient p2 = createPatient("BN0002", "Phạm Thu Hà", LocalDate.of(1985, 11, 23), Gender.FEMALE, "0912345678", "Quận 3, TP.HCM");
            createPatient("BN0003", "Hoàng Đức Minh", LocalDate.of(2000, 2, 8), Gender.MALE, "0987654321", "Thủ Đức, TP.HCM");

            User doctor = userRepository.findByUsername("doctor").orElse(null);
            if (doctor != null && appointmentRepository.count() == 0) {
                Appointment pending = new Appointment();
                pending.setPatient(p1);
                pending.setDoctor(doctor);
                pending.setScheduledAt(LocalDateTime.now().plusDays(1).withHour(9).withMinute(0).withSecond(0).withNano(0));
                pending.setReason("Khám tổng quát định kỳ");
                pending.setStatus(AppointmentStatus.PENDING);
                appointmentRepository.save(pending);

                Appointment done = new Appointment();
                done.setPatient(p2);
                done.setDoctor(doctor);
                done.setScheduledAt(LocalDateTime.now().minusDays(1).withHour(14).withMinute(30).withSecond(0).withNano(0));
                done.setReason("Đau đầu, sốt nhẹ");
                done.setStatus(AppointmentStatus.COMPLETED);
                done.setNotes("Cảm cúm thông thường, nghỉ ngơi và uống nhiều nước.");
                appointmentRepository.save(done);
            }
        }
    }

    private Patient createPatient(String code, String name, LocalDate dob, Gender gender, String phone, String address) {
        Patient p = new Patient();
        p.setPatientCode(code);
        p.setFullName(name);
        p.setDateOfBirth(dob);
        p.setGender(gender);
        p.setPhone(phone);
        p.setAddress(address);
        return patientRepository.save(p);
    }
}
