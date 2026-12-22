*** Settings ***
Documentation     Kiểm thử luồng đặt lịch khám liên vai trò, chuyển trạng thái và RBAC
Resource          ../resources/his_keywords.robot
Suite Setup       Setup Appointment Suite
Suite Teardown    Delete All Sessions

*** Test Cases ***
Complete Workflow From Booking To Doctor Completion
    [Tags]    appointments    workflow    smoke
    ${patient}=    Create Patient Via API    ${RECEP_HEADERS}    RF Bệnh Nhân Khám
    ${patient_id}=    Set Variable    ${patient}[id]
    ${appt}=    Create Appointment Via API    ${RECEP_HEADERS}    ${patient_id}    ${DOCTOR_ID}    reason=Khám nội tổng quát
    ${appt_id}=    Set Variable    ${appt}[id]
    Should Be Equal As Strings    ${appt}[status]    PENDING

    # Receptionist cannot delete patient while appointment is PENDING
    DELETE On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${RECEP_HEADERS}    expected_status=409

    # Receptionist cannot complete an appointment (RBAC 403)
    ${note_body}=    Create Dictionary    notes=Lễ tân không được phép
    PATCH On Session    ${SESSION_NAME}    /appointments/${appt_id}/complete    headers=${RECEP_HEADERS}    json=${note_body}    expected_status=403

    # Doctor completes the appointment
    ${doctor_note}=    Create Dictionary    notes=Đã khám xong, kê đơn 5 ngày
    ${done_res}=    PATCH On Session    ${SESSION_NAME}    /appointments/${appt_id}/complete    headers=${DOCTOR_HEADERS}    json=${doctor_note}    expected_status=200
    Should Be Equal As Strings    ${done_res.json()}[status]    COMPLETED
    Should Be Equal As Strings    ${done_res.json()}[notes]    Đã khám xong, kê đơn 5 ngày

    # Cannot complete or cancel an already COMPLETED appointment (409)
    PATCH On Session    ${SESSION_NAME}    /appointments/${appt_id}/complete    headers=${DOCTOR_HEADERS}    json=${doctor_note}    expected_status=409
    PATCH On Session    ${SESSION_NAME}    /appointments/${appt_id}/cancel    headers=${RECEP_HEADERS}    expected_status=409

    [Teardown]    Delete Patient Safely    ${RECEP_HEADERS}    ${patient_id}

Receptionist Can Cancel Pending Appointment And Duplicate Cancel Fails
    [Tags]    appointments    state-transition
    ${patient}=    Create Patient Via API    ${RECEP_HEADERS}    RF Bệnh Nhân Hủy Lịch
    ${patient_id}=    Set Variable    ${patient}[id]
    ${appt}=    Create Appointment Via API    ${RECEP_HEADERS}    ${patient_id}    ${DOCTOR_ID}    reason=Khám răng
    ${appt_id}=    Set Variable    ${appt}[id]

    ${cancel_res}=    PATCH On Session    ${SESSION_NAME}    /appointments/${appt_id}/cancel    headers=${RECEP_HEADERS}    expected_status=200
    Should Be Equal As Strings    ${cancel_res.json()}[status]    CANCELLED

    # Cannot cancel again -> 409 Conflict
    PATCH On Session    ${SESSION_NAME}    /appointments/${appt_id}/cancel    headers=${RECEP_HEADERS}    expected_status=409

    [Teardown]    Delete Patient Safely    ${RECEP_HEADERS}    ${patient_id}

Create Appointment With Receptionist As Doctor Should Return 400
    [Tags]    appointments    negative    validation
    ${patient}=    Create Patient Via API    ${RECEP_HEADERS}    RF Sai Bác Sĩ
    ${patient_id}=    Set Variable    ${patient}[id]
    ${me_res}=    GET On Session    ${SESSION_NAME}    /auth/me    headers=${RECEP_HEADERS}    expected_status=200
    ${recep_id}=    Set Variable    ${me_res.json()}[id]

    ${payload}=    Create Dictionary
    ...    patientId=${patient_id}
    ...    doctorId=${recep_id}
    ...    scheduledAt=2026-12-30T10:00:00
    ...    reason=Kiểm thử sai vai trò bác sĩ
    ${response}=    POST On Session    ${SESSION_NAME}    /appointments    headers=${RECEP_HEADERS}    json=${payload}    expected_status=400
    Should Be Equal As Integers    ${response.json()}[status]    400

    [Teardown]    Delete Patient Safely    ${RECEP_HEADERS}    ${patient_id}

*** Keywords ***
Setup Appointment Suite
    Create HIS API Session
    ${recep_headers}=    Get Receptionist Headers
    ${doctor_headers}=    Get Doctor Headers
    ${doctor_id}=    Get First Doctor Id    ${recep_headers}
    Set Suite Variable    ${RECEP_HEADERS}    ${recep_headers}
    Set Suite Variable    ${DOCTOR_HEADERS}    ${doctor_headers}
    Set Suite Variable    ${DOCTOR_ID}    ${doctor_id}
