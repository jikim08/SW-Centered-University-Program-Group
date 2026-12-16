package kr.ac.swportal.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {
  private final AuthService service;
  private final UserRepository users;

  public AuthController(AuthService service, UserRepository users) {
    this.service = service;
    this.users = users;
  }

  public record Register(
      @NotBlank @Email @Size(max = 150) String email,
      @NotBlank @Size(min = 8, max = 64) String password,
      @NotBlank @Size(max = 60) String name,
      @NotBlank @Size(max = 30) String student_number,
      @NotBlank @Size(max = 100) String department) {}

  public record Login(
      @NotBlank String email,
      @NotBlank @Size(max = 64) String password,
      @Pattern(regexp = "STUDENT|PROFESSOR|MANAGER") @NotNull String role) {}

  @PostMapping("/auth/register")
  Map<String, Object> register(@Valid @RequestBody Register r) {
    return service.register(r);
  }

  @PostMapping("/auth/login")
  Map<String, Object> login(@Valid @RequestBody Login r) {
    return service.login(r);
  }

  @GetMapping("/auth/me")
  Map<String, Object> me(@AuthenticationPrincipal Actor a) {
    return users.byId(a.id());
  }

  @GetMapping("/health")
  Map<String, String> health() {
    return Map.of("status", "UP");
  }
}
