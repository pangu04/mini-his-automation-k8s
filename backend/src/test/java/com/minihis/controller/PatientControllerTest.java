package com.minihis.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.minihis.config.SecurityConfig;
import com.minihis.dto.PatientRequest;
import com.minihis.dto.PatientResponse;
import com.minihis.entity.Gender;
import com.minihis.security.JwtAuthFilter;
import com.minihis.security.JwtService;
import com.minihis.service.PatientService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(PatientController.class)
@Import({SecurityConfig.class, JwtAuthFilter.class})
class PatientControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private PatientService patientService;

    @MockBean
    private JwtService jwtService;

    @Test
    @WithMockUser(roles = "RECEPTIONIST")
    void createPatient_asReceptionist_withValidData_shouldReturn201() throws Exception {
        PatientRequest request = new PatientRequest(
                "Trần Thị Mai",
                LocalDate.of(1998, 7, 20),
                Gender.FEMALE,
                "0912345678",
                "Đà Nẵng"
        );
        PatientResponse response = new PatientResponse(
                10L, "BN0010", "Trần Thị Mai", LocalDate.of(1998, 7, 20),
                Gender.FEMALE, "0912345678", "Đà Nẵng", Instant.now()
        );
        when(patientService.create(any(PatientRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/patients")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.patientCode").value("BN0010"))
                .andExpect(jsonPath("$.fullName").value("Trần Thị Mai"));
    }

    @Test
    @WithMockUser(roles = "RECEPTIONIST")
    void createPatient_asReceptionist_withInvalidPhone_shouldReturn400() throws Exception {
        PatientRequest request = new PatientRequest(
                "Trần Thị Mai",
                LocalDate.of(1998, 7, 20),
                Gender.FEMALE,
                "12345",
                "Đà Nẵng"
        );

        mockMvc.perform(post("/api/patients")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @WithMockUser(roles = "DOCTOR")
    void deletePatient_asDoctor_shouldReturn403() throws Exception {
        mockMvc.perform(delete("/api/patients/1"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getPatients_withoutAuth_shouldReturn401() throws Exception {
        mockMvc.perform(get("/api/patients"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }
}
