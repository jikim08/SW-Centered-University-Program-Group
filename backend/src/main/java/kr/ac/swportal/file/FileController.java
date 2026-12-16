package kr.ac.swportal.file;

import java.nio.charset.StandardCharsets;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class FileController {
  private final FileService service;

  public FileController(FileService service) {
    this.service = service;
  }

  @PostMapping("/files")
  Map<String, Object> upload(
      @AuthenticationPrincipal Actor a, @RequestParam String kind, @RequestParam MultipartFile file)
      throws java.io.IOException {
    return service.upload(a, kind, file);
  }

  @GetMapping("/files/{id}")
  ResponseEntity<byte[]> download(@AuthenticationPrincipal Actor a, @PathVariable String id) {
    var file = service.get(a, id);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(file.get("mime").toString()))
        .header("Cache-Control", "no-store")
        .header("X-Content-Type-Options", "nosniff")
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment()
                .filename(file.get("name").toString(), StandardCharsets.UTF_8)
                .build()
                .toString())
        .body((byte[]) file.get("data"));
  }

  @GetMapping("/signature-profile")
  Map<String, Object> profile(@AuthenticationPrincipal Actor a) {
    return service.profile(a);
  }
}
