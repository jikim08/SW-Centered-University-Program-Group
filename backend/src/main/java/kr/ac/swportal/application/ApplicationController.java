package kr.ac.swportal.application;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {
  private final ApplicationService service;

  public ApplicationController(ApplicationService service) {
    this.service = service;
  }

  public record Version(@Min(1) int version) {}

  public record Signature(
      @Min(1) int version, boolean accept, @NotNull @Size(max = 2000) String reason) {}

  public record Review(
      @Min(1) int version,
      boolean accept,
      @NotNull @Size(max = 2000) String reason,
      @NotNull @Size(max = 2000) String correction) {}

  public record Payment(
      @Min(1) int version, @NotBlank String date, @Min(1) @Max(100000000) long amount) {}

  @GetMapping
  Map<String, Object> list(
      @AuthenticationPrincipal Actor a,
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String status,
      @RequestParam(defaultValue = "false") boolean payments,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "8") int size) {
    return service.list(a, q, status, payments, page, size);
  }

  @GetMapping("/{id}")
  Map<String, Object> detail(@AuthenticationPrincipal Actor a, @PathVariable long id) {
    return service.detail(a, id);
  }

  @PostMapping
  Map<String, Object> create(
      @AuthenticationPrincipal Actor a, @Valid @RequestBody ApplicationInput r) {
    return service.save(a, null, r);
  }

  @PutMapping("/{id}")
  Map<String, Object> edit(
      @AuthenticationPrincipal Actor a,
      @PathVariable long id,
      @Valid @RequestBody ApplicationInput r) {
    return service.save(a, id, r);
  }

  @DeleteMapping("/{id}")
  Map<String, Boolean> delete(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @RequestParam int version) {
    service.delete(a, id, version);
    return Map.of("ok", true);
  }

  @PostMapping("/{id}/request-signature")
  Map<String, Object> request(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Version r) {
    return service.requestSignature(a, id, r.version());
  }

  @PostMapping("/{id}/signature")
  Map<String, Object> sign(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Signature r) {
    return service.sign(a, id, r.version(), r.accept(), r.reason());
  }

  @PostMapping("/{id}/submit")
  Map<String, Object> submit(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Version r) {
    return service.submit(a, id, r.version());
  }

  @PostMapping("/{id}/review")
  Map<String, Object> review(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Review r) {
    return service.review(a, id, r.version(), r.accept(), r.reason(), r.correction());
  }

  @PostMapping("/{id}/schedule")
  Map<String, Object> schedule(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Payment r) {
    return service.schedule(a, id, r.version(), r.date(), r.amount());
  }

  @PostMapping("/{id}/pay")
  Map<String, Object> pay(
      @AuthenticationPrincipal Actor a, @PathVariable long id, @Valid @RequestBody Payment r) {
    return service.pay(a, id, r.version(), r.date(), r.amount());
  }
}
