FROM eclipse-temurin:21-jdk-jammy AS build
WORKDIR /build
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline
COPY src src
RUN ./mvnw -B package -DskipTests

FROM eclipse-temurin:21-jre-jammy
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 swportal && useradd --uid 10001 --gid 10001 --no-create-home swportal \
    && mkdir /data && chown swportal:swportal /data
WORKDIR /app
COPY --from=build /build/target/swportal-1.0.0.jar app.jar
USER swportal
ENV SQLITE_PATH=/data/swportal.db PORT=8080
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
