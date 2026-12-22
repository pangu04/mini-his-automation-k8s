*** Settings ***
Documentation     API & BDD acceptance tests cho xác thực JWT và kiểm tra health endpoint
Resource          ../resources/his_keywords.robot
Suite Setup       Create HIS API Session
Suite Teardown    Delete All Sessions

*** Test Cases ***
Health Endpoint Should Return Status UP
    [Tags]    smoke    health
    ${response}=    GET On Session    ${SESSION_NAME}    /health    expected_status=200
    ${body}=    Set Variable    ${response.json()}
    Should Be Equal As Strings    ${body}[status]    UP
    Should Be Equal As Strings    ${body}[service]    mini-his-backend

Receptionist Should Login Successfully
    [Tags]    smoke    auth
    ${payload}=    Create Dictionary    username=${RECEP_USER}    password=${RECEP_PASS}
    ${response}=    POST On Session    ${SESSION_NAME}    /auth/login    json=${payload}    expected_status=200
    ${body}=    Set Variable    ${response.json()}
    Should Not Be Empty    ${body}[token]
    Should Be Equal As Strings    ${body}[user][role]    RECEPTIONIST

Doctor Should Login Successfully
    [Tags]    auth
    ${payload}=    Create Dictionary    username=${DOCTOR_USER}    password=${DOCTOR_PASS}
    ${response}=    POST On Session    ${SESSION_NAME}    /auth/login    json=${payload}    expected_status=200
    ${body}=    Set Variable    ${response.json()}
    Should Not Be Empty    ${body}[token]
    Should Be Equal As Strings    ${body}[user][role]    DOCTOR

Login With Wrong Password Should Return 401
    [Tags]    auth    negative
    ${payload}=    Create Dictionary    username=${RECEP_USER}    password=WrongPassword123
    ${response}=    POST On Session    ${SESSION_NAME}    /auth/login    json=${payload}    expected_status=401
    Should Be Equal As Integers    ${response.json()}[status]    401

Authenticated User Can Read Profile Via Me Endpoint
    [Tags]    auth
    ${headers}=    Get Receptionist Headers
    ${response}=    GET On Session    ${SESSION_NAME}    /auth/me    headers=${headers}    expected_status=200
    Should Be Equal As Strings    ${response.json()}[username]    ${RECEP_USER}

Accessing Protected Endpoint Without Token Should Return 401
    [Tags]    auth    security
    ${response}=    GET On Session    ${SESSION_NAME}    /patients    expected_status=401
    Should Be Equal As Integers    ${response.json()}[status]    401

Accessing Protected Endpoint With Invalid Token Should Return 401
    [Tags]    auth    security
    ${bad_headers}=    Create Dictionary    Authorization=Bearer invalid.jwt.token
    ${response}=    GET On Session    ${SESSION_NAME}    /auth/me    headers=${bad_headers}    expected_status=401
    Should Be Equal As Integers    ${response.json()}[status]    401
