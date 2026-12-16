package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import kr.ac.swportal.auth.*;
import kr.ac.swportal.common.Store;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:auth-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false"
    })
class AuthTest {
  @Autowired AuthService auth;
  @Autowired Store db;
  @Autowired JwtTokens tokens;

  @Test
  void studentRegistrationHashesPasswordAndIssuesSignedToken() {
    var result =
        auth.register(
            new AuthController.Register(
                "student@test.kr", "password123", "학생", "20260001", "컴퓨터공학부"));
    var user = db.one("SELECT * FROM users WHERE email=?", "student@test.kr");
    assertThat(user.get("role")).isEqualTo("STUDENT");
    assertThat(user.get("password_hash").toString()).startsWith("$2").doesNotContain("password123");
    assertThat(tokens.verify(result.get("token").toString())).isEqualTo(Store.num(user, "id"));
    assertThatThrownBy(
            () -> auth.login(new AuthController.Login("student@test.kr", "password123", "MANAGER")))
        .hasMessageContaining("역할");
  }
}
