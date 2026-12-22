# Stage 1: Tải sẵn dependencies để tận dụng Docker cache
FROM maven:3.9-eclipse-temurin-17 AS deps
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Stage 2: Chạy Unit Tests (JUnit 5 + Mockito + MockMvc)
FROM deps AS test
COPY src ./src
RUN mvn test -B

# Stage 3: Đóng gói file JAR
FROM test AS build
RUN mvn package -DskipTests -B

# Stage 4: Runtime image gọn nhẹ, chạy bằng user không phải root
FROM eclipse-temurin:17-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /app/target/mini-his-backend-1.0.0.jar app.jar
RUN chown appuser:appgroup app.jar

USER appuser
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
