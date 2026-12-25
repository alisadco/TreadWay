FROM maven:3.9-eclipse-temurin-21 AS deps
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src src

# run this image to run every test; they need Docker for a throwaway Postgres
FROM deps AS test
CMD ["mvn", "-B", "verify"]

FROM deps AS build
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:21-jre
LABEL app=treadbay
COPY --from=build /app/target/*.jar /app.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app.jar"]
