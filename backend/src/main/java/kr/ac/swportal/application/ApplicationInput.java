package kr.ac.swportal.application;

import jakarta.validation.constraints.*;
import java.util.*;

public record ApplicationInput(
    @Min(1) long program_id,
    @NotBlank String type,
    @NotBlank @Size(max = 200) String title,
    @NotNull @Size(max = 6000) String purpose,
    @NotNull String used_from,
    @NotNull String used_to,
    @Min(0) @Max(100000000) long amount,
    @NotNull Map<String, Object> details,
    Long professor_id,
    @NotNull @Size(max = 20) List<String> evidence_ids,
    @Min(1) int version) {}
