*** Settings ***
Documentation     Kiểm thử CRUD, tìm kiếm, validation và RBAC cho API Bệnh nhân
Resource          ../resources/his_keywords.robot
Suite Setup       Setup Patient Suite
Suite Teardown    Delete All Sessions

*** Test Cases ***
Receptionist Can Create Read Search Update And Delete Patient
    [Tags]    patients    crud    smoke
    ${created}=    Create Patient Via API    ${RECEP_HEADERS}    RF Bệnh Nhân CRUD    phone=0905123456
    ${patient_id}=    Set Variable    ${created}[id]
    ${patient_code}=    Set Variable    ${created}[patientCode]
    Should Start With    ${patient_code}    BN

    # Read
    ${read_res}=    GET On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${RECEP_HEADERS}    expected_status=200
    Should Be Equal As Strings    ${read_res.json()}[fullName]    RF Bệnh Nhân CRUD

    # Search
    ${params}=    Create Dictionary    search=${patient_code}
    ${search_res}=    GET On Session    ${SESSION_NAME}    /patients    headers=${RECEP_HEADERS}    params=${params}    expected_status=200
    Length Should Be    ${search_res.json()}    1

    # Update
    ${update_payload}=    Create Dictionary
    ...    fullName=RF Bệnh Nhân Đã Sửa
    ...    dateOfBirth=1995-04-10
    ...    gender=FEMALE
    ...    phone=0911222333
    ...    address=Đà Nẵng
    ${update_res}=    PUT On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${RECEP_HEADERS}    json=${update_payload}    expected_status=200
    Should Be Equal As Strings    ${update_res.json()}[fullName]    RF Bệnh Nhân Đã Sửa
    Should Be Equal As Strings    ${update_res.json()}[phone]    0911222333

    # Delete & verify 404
    DELETE On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${RECEP_HEADERS}    expected_status=204
    GET On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${RECEP_HEADERS}    expected_status=404

Create Patient With Invalid Phone Should Return 400
    [Tags]    patients    validation    negative
    ${payload}=    Create Dictionary
    ...    fullName=RF Lỗi SĐT
    ...    dateOfBirth=1990-01-01
    ...    gender=MALE
    ...    phone=abc123
    ...    address=Hà Nội
    ${response}=    POST On Session    ${SESSION_NAME}    /patients    headers=${RECEP_HEADERS}    json=${payload}    expected_status=400
    Should Be Equal As Integers    ${response.json()}[status]    400

Get Non Existent Patient Should Return 404
    [Tags]    patients    negative
    ${response}=    GET On Session    ${SESSION_NAME}    /patients/999999    headers=${RECEP_HEADERS}    expected_status=404
    Should Be Equal As Integers    ${response.json()}[status]    404

Doctor Should Not Be Allowed To Create Patient
    [Tags]    patients    rbac    security
    ${payload}=    Create Dictionary
    ...    fullName=RF Bác Sĩ Tạo
    ...    dateOfBirth=1992-06-15
    ...    gender=MALE
    ...    phone=0988776655
    ...    address=Huế
    ${response}=    POST On Session    ${SESSION_NAME}    /patients    headers=${DOCTOR_HEADERS}    json=${payload}    expected_status=403
    Should Be Equal As Integers    ${response.json()}[status]    403

Doctor Should Not Be Allowed To Delete Patient
    [Tags]    patients    rbac    security
    ${created}=    Create Patient Via API    ${RECEP_HEADERS}    RF Bảo Vệ Xóa
    ${patient_id}=    Set Variable    ${created}[id]
    ${response}=    DELETE On Session    ${SESSION_NAME}    /patients/${patient_id}    headers=${DOCTOR_HEADERS}    expected_status=403
    Should Be Equal As Integers    ${response.json()}[status]    403
    [Teardown]    Delete Patient Safely    ${RECEP_HEADERS}    ${patient_id}

*** Keywords ***
Setup Patient Suite
    Create HIS API Session
    ${recep_headers}=    Get Receptionist Headers
    ${doctor_headers}=    Get Doctor Headers
    Set Suite Variable    ${RECEP_HEADERS}    ${recep_headers}
    Set Suite Variable    ${DOCTOR_HEADERS}    ${doctor_headers}
