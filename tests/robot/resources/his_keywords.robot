*** Settings ***
Library     RequestsLibrary
Library     Collections
Resource    variables.robot

*** Keywords ***
Create HIS API Session
    Create Session    ${SESSION_NAME}    ${BASE_URL}    timeout=${DEFAULT_TIMEOUT}    disable_warnings=1

Login And Get Auth Headers
    [Arguments]    ${username}    ${password}
    ${payload}=    Create Dictionary    username=${username}    password=${password}
    ${response}=    POST On Session    ${SESSION_NAME}    /auth/login    json=${payload}    expected_status=200
    ${body}=    Set Variable    ${response.json()}
    ${token}=    Set Variable    ${body}[token]
    ${headers}=    Create Dictionary    Authorization=Bearer ${token}    Content-Type=application/json
    RETURN    ${headers}

Get Receptionist Headers
    ${headers}=    Login And Get Auth Headers    ${RECEP_USER}    ${RECEP_PASS}
    RETURN    ${headers}

Get Doctor Headers
    ${headers}=    Login And Get Auth Headers    ${DOCTOR_USER}    ${DOCTOR_PASS}
    RETURN    ${headers}

Get First Doctor Id
    [Arguments]    ${headers}
    ${response}=    GET On Session    ${SESSION_NAME}    /doctors    headers=${headers}    expected_status=200
    ${doctors}=    Set Variable    ${response.json()}
    Should Not Be Empty    ${doctors}
    RETURN    ${doctors}[0][id]

Create Patient Via API
    [Arguments]    ${headers}    ${full_name}    ${dob}=1995-04-10    ${gender}=MALE    ${phone}=0908887766    ${address}=TP.HCM
    ${payload}=    Create Dictionary
    ...    fullName=${full_name}
    ...    dateOfBirth=${dob}
    ...    gender=${gender}
    ...    phone=${phone}
    ...    address=${address}
    ${response}=    POST On Session    ${SESSION_NAME}    /patients    headers=${headers}    json=${payload}    expected_status=201
    RETURN    ${response.json()}

Delete Patient Safely
    [Arguments]    ${headers}    ${patient_id}
    DELETE On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${headers}    expected_status=any

Create Appointment Via API
    [Arguments]    ${headers}    ${patient_id}    ${doctor_id}    ${scheduled_at}=2026-12-30T09:30:00    ${reason}=Khám test tự động
    ${payload}=    Create Dictionary
    ...    patientId=${patient_id}
    ...    doctorId=${doctor_id}
    ...    scheduledAt=${scheduled_at}
    ...    reason=${reason}
    ${response}=    POST On Session    ${SESSION_NAME}    /appointments    headers=${headers}    json=${payload}    expected_status=201
    RETURN    ${response.json()}

Cancel Appointment Quietly
    [Arguments]    ${headers}    ${appointment_id}
    PATCH On Session    ${SESSION_NAME}    /appointments/${appointment_id}/cancel    headers=${headers}    expected_status=any
