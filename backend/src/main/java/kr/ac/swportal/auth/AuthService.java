package kr.ac.swportal.auth;

import java.util.Map;
import kr.ac.swportal.common.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final JwtTokens tokens;

  public AuthService(UserRepository users, PasswordEncoder encoder, JwtTokens tokens) {
    this.users = users;
    this.encoder = encoder;
    this.tokens = tokens;
  }

  @Transactional
  public Map<String, Object> register(AuthController.Register r) {
    ApiException.check(
        r.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72,
        400,
        "비밀번호는 UTF-8 기준 72바이트 이하여야 합니다.");
    ApiException.check(users.byEmail(r.email().trim()).isEmpty(), 409, "이미 가입된 이메일입니다.");
    long id =
        users.create(
            r.email().trim().toLowerCase(java.util.Locale.ROOT),
            encoder.encode(r.password()),
            r.name().trim(),
            "STUDENT",
            r.student_number().trim(),
            r.department().trim());
    return Map.of("token", tokens.issue(id), "user", users.byId(id));
  }

  public Map<String, Object> login(AuthController.Login r) {
    var u =
        users
            .byEmail(r.email().trim())
            .orElseThrow(() -> new ApiException(401, "이메일 또는 비밀번호를 확인해주세요."));
    ApiException.check(
        encoder.matches(r.password(), u.get("password_hash").toString())
            && r.role().equals(u.get("role")),
        401,
        "이메일, 비밀번호 또는 역할을 확인해주세요.");
    long id = Store.num(u, "id");
    return Map.of("token", tokens.issue(id), "user", users.byId(id));
  }
}
