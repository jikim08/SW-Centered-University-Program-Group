package kr.ac.swportal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import kr.ac.swportal.auth.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:http-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
@AutoConfigureMockMvc
class HttpSecurityTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;

  @Test
  void anonymousAndTamperedTokensCannotAccessProtectedApi() throws Exception {
    mvc.perform(get("/api/programs")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/programs/1/thumbnail")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/programs").header("Authorization", "Bearer forged-token"))
        .andExpect(status().isUnauthorized());
    mvc.perform(get("/api/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("UP"));
  }

  @Test
  void publicRegistrationCannotChoosePrivilegedRole() throws Exception {
    String body =
        json.writeValueAsString(
            Map.of(
                "email",
                UUID.randomUUID() + "@test.kr",
                "password",
                "password123",
                "name",
                "학생",
                "student_number",
                UUID.randomUUID().toString().substring(0, 20),
                "department",
                "SW",
                "role",
                "MANAGER"));
    var response =
        mvc.perform(
                post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.role").value("STUDENT"))
            .andReturn();
    String token = json.readTree(response.getResponse().getContentAsString()).get("token").asText();
    mvc.perform(
            post("/api/programs")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    json.writeValueAsString(
                        Map.of(
                            "title",
                            "사업",
                            "description",
                            "설명",
                            "recruitment_end",
                            "2027-01-01",
                            "end_date",
                            "2027-02-01",
                            "signature_required",
                            false,
                            "types",
                            List.of(Map.of("type", "MEETING", "max_amount", 300000))))))
        .andExpect(status().isForbidden());
    mvc.perform(get("/api/programs?page=0").header("Authorization", "Bearer " + token))
        .andExpect(status().isBadRequest());
  }

  @Test
  void malformedDatesReturnValidationError() throws Exception {
    var tokenUser = usersForDates();
    mvc.perform(
            post("/api/programs")
                .header("Authorization", "Bearer " + tokenUser)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    json.writeValueAsString(
                        Map.of(
                            "title",
                            "사업",
                            "description",
                            "설명",
                            "recruitment_end",
                            "not-a-date",
                            "end_date",
                            "2027-02-01",
                            "signature_required",
                            false,
                            "types",
                            List.of(Map.of("type", "MEETING", "max_amount", 300000))))))
        .andExpect(status().isBadRequest());
  }

  @Autowired UserRepository users;
  @Autowired JwtTokens tokens;

  String usersForDates() {
    return tokens.issue(
        users.create(UUID.randomUUID() + "@test.kr", "hash", "담당자", "MANAGER", null, "SW"));
  }
}
