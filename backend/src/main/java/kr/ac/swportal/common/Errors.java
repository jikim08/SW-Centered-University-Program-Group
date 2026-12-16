package kr.ac.swportal.common;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
public class Errors {
  @ExceptionHandler(ApiException.class)
  ResponseEntity<?> api(ApiException e) {
    return ResponseEntity.status(e.status).body(Map.of("message", e.getMessage()));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<?> conflict(DataIntegrityViolationException e) {
    return ResponseEntity.status(409).body(Map.of("message", "이미 처리되었거나 중복된 요청입니다."));
  }

  @ExceptionHandler({
    MethodArgumentNotValidException.class,
    IllegalArgumentException.class,
    org.springframework.http.converter.HttpMessageNotReadableException.class,
    org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
    java.time.DateTimeException.class,
    ArithmeticException.class
  })
  ResponseEntity<?> bad(Exception e) {
    return ResponseEntity.badRequest().body(Map.of("message", "입력값과 날짜·금액 형식을 확인해주세요."));
  }

  @ExceptionHandler(MaxUploadSizeExceededException.class)
  ResponseEntity<?> large(Exception e) {
    return ResponseEntity.status(413).body(Map.of("message", "파일은 10MB 이하만 업로드할 수 있습니다."));
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<?> internal(Exception e) {
    org.slf4j.LoggerFactory.getLogger(Errors.class).error("API request failed", e);
    return ResponseEntity.internalServerError()
        .body(Map.of("message", "요청 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요."));
  }
}
