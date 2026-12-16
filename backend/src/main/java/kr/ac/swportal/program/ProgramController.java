package kr.ac.swportal.program;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ProgramController {
  private final ProgramService service;

  public ProgramController(ProgramService service) {
    this.service = service;
  }

  @GetMapping("/programs")
  Map<String, Object> list(
      @AuthenticationPrincipal Actor a,
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String status,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "8") int size) {
    return service.list(a, q, status, page, size);
  }

  @GetMapping("/programs/{id}")
  Map<String, Object> detail(@AuthenticationPrincipal Actor a, @PathVariable long id) {
    return service.detail(a, id);
  }

  @PostMapping("/programs")
  Map<String, Object> create(
      @AuthenticationPrincipal Actor a, @Valid @RequestBody ProgramService.Input r) {
    return service.save(a, null, r);
  }

  @PutMapping("/programs/{id}")
  Map<String, Object> update(
      @AuthenticationPrincipal Actor a,
      @PathVariable long id,
      @Valid @RequestBody ProgramService.Input r) {
    return service.save(a, id, r);
  }

  @PostMapping("/programs/{id}/participations")
  Map<String, Boolean> enroll(@AuthenticationPrincipal Actor a, @PathVariable long id) {
    service.enroll(a, id);
    return Map.of("ok", true);
  }

  @GetMapping("/participations")
  Map<String, Object> participations(
      @AuthenticationPrincipal Actor a,
      @RequestParam(defaultValue = "0") long program_id,
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String status,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "8") int size) {
    return service.participations(a, program_id, q, status, page, size);
  }

  public record Decision(@NotBlank String status, @NotNull @Size(max = 2000) String reason) {}

  @PostMapping("/participations/{id}/decision")
  Map<String, Boolean> decide(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Decision r) {
    service.decide(a, id, r.status(), r.reason());
    return Map.of("ok", true);
  }

  @GetMapping("/professors")
  List<Map<String, Object>> professors() {
    return service.professors();
  }

  @GetMapping("/programs/eligible")
  List<Map<String, Object>> eligible(@AuthenticationPrincipal Actor a) {
    return service.eligible(a);
  }
}
