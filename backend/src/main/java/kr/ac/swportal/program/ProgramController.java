package kr.ac.swportal.program;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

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

  @PostMapping(value = "/programs", consumes = MediaType.APPLICATION_JSON_VALUE)
  Map<String, Object> create(
      @AuthenticationPrincipal Actor a, @Valid @RequestBody ProgramService.Input r) {
    return service.save(a, null, r);
  }

  @PostMapping(value = "/programs", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  Map<String, Object> createWithThumbnail(
      @AuthenticationPrincipal Actor a,
      @RequestPart("program") @Valid ProgramService.Input r,
      @RequestPart(value = "thumbnail", required = false) MultipartFile thumbnail) {
    return service.save(a, null, r, thumbnail, false);
  }

  @PutMapping(value = "/programs/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
  Map<String, Object> update(
      @AuthenticationPrincipal Actor a,
      @PathVariable long id,
      @Valid @RequestBody ProgramService.Input r) {
    return service.save(a, id, r);
  }

  @PutMapping(value = "/programs/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  Map<String, Object> updateWithThumbnail(
      @AuthenticationPrincipal Actor a,
      @PathVariable long id,
      @RequestPart("program") @Valid ProgramService.Input r,
      @RequestPart(value = "thumbnail", required = false) MultipartFile thumbnail,
      @RequestParam(value = "remove_thumbnail", defaultValue = "false") boolean removeThumbnail) {
    return service.save(a, id, r, thumbnail, removeThumbnail);
  }

  @GetMapping("/programs/{id}/thumbnail")
  ResponseEntity<byte[]> thumbnail(@AuthenticationPrincipal Actor a, @PathVariable long id) {
    var thumbnail = service.thumbnail(a, id);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(thumbnail.mime()))
        .cacheControl(CacheControl.noStore())
        .header("X-Content-Type-Options", "nosniff")
        .body(thumbnail.data());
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
