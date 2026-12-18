package kr.ac.swportal.program;

import static kr.ac.swportal.common.ApiException.check;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import kr.ac.swportal.common.*;
import kr.ac.swportal.file.ImageFiles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProgramService {
  public static final Set<String> TYPES =
      Set.of("MEETING", "EXPERT", "MATERIAL", "SOFTWARE", "TRAVEL", "OTHER");

  public record TypeLimit(@NotNull String type, @Min(1) @Max(100000000) long max_amount) {}

  public record Input(
      @NotBlank @Size(max = 160) String title,
      @NotBlank @Size(max = 6000) String description,
      @NotBlank String recruitment_end,
      @NotBlank String end_date,
      boolean signature_required,
      @NotEmpty @Size(max = 6) List<@Valid TypeLimit> types) {}

  private final ProgramRepository repo;
  private final Clock clock;

  public ProgramService(ProgramRepository repo, Clock clock) {
    this.repo = repo;
    this.clock = clock;
  }

  public LocalDate today() {
    return LocalDate.now(clock);
  }

  public boolean ended(Map<String, Object> p) {
    return LocalDate.parse(p.get("end_date").toString()).isBefore(today());
  }

  public void owner(Actor a, Map<String, Object> p) {
    a.require("MANAGER");
    check(Store.num(p, "manager_id") == a.id(), 403, "담당 사업만 처리할 수 있습니다.");
  }

  public Map<String, Object> detail(Actor a, long id) {
    var p = repo.get(id);
    if (a.is("MANAGER")) owner(a, p);
    p.put("types", repo.types(id));
    p.put("participation_status", repo.participation(id, a.id()));
    p.put(
        "status",
        ended(p)
            ? "ENDED"
            : LocalDate.parse(p.get("recruitment_end").toString()).isBefore(today())
                ? "CLOSED"
                : "OPEN");
    return p;
  }

  private void validate(Input r) {
    check(
        !LocalDate.parse(r.end_date()).isBefore(LocalDate.parse(r.recruitment_end())),
        400,
        "사업 종료일은 모집 마감일 이후여야 합니다.");
    var seen = new HashSet<String>();
    for (var t : r.types())
      check(
          TYPES.contains(t.type())
              && t.max_amount() > 0
              && t.max_amount() <= 100000000
              && seen.add(t.type()),
          400,
          "지원 유형과 금액 기준을 확인해주세요.");
  }

  @Transactional
  public Map<String, Object> save(Actor a, Long id, Input r) {
    return save(a, id, r, null, false);
  }

  @Transactional
  public Map<String, Object> save(
      Actor a, Long id, Input r, MultipartFile thumbnail, boolean removeThumbnail) {
    a.require("MANAGER");
    if (id != null) owner(a, repo.get(id));
    validate(r);
    check(thumbnail == null || !removeThumbnail, 400, "썸네일 교체와 삭제는 함께 요청할 수 없습니다.");
    var image = thumbnail == null ? null : ImageFiles.thumbnail(thumbnail);
    if (id == null) id = repo.create(a.id(), r);
    else repo.update(id, r);
    repo.types(id, r.types());
    if (image != null) repo.saveThumbnail(id, image);
    else if (removeThumbnail) repo.deleteThumbnail(id);
    return detail(a, id);
  }

  public ImageFiles.Thumbnail thumbnail(Actor a, long id) {
    if (a.is("MANAGER")) owner(a, repo.get(id));
    return repo.thumbnail(id);
  }

  public Map<String, Object> list(Actor a, String q, String status, int page, int size) {
    check(
        status.isBlank() || Set.of("OPEN", "CLOSED", "ENDED").contains(status),
        400,
        "사업 상태를 확인해주세요.");
    return repo.list(
        a.id(), a.is("MANAGER") ? a.id() : null, q, status, today().toString(), page, size);
  }

  @Transactional
  public void enroll(Actor a, long id) {
    a.require("STUDENT");
    var p = repo.get(id);
    check(
        !ended(p) && !LocalDate.parse(p.get("recruitment_end").toString()).isBefore(today()),
        409,
        "모집이 마감된 사업입니다.");
    check(repo.participation(id, a.id()).equals("NONE"), 409, "이미 참여 신청한 사업입니다.");
    repo.enroll(id, a.id());
  }

  @Transactional
  public void decide(Actor a, long id, String status, String reason) {
    var e = repo.participation(id);
    owner(a, repo.get(Store.num(e, "program_id")));
    check(Set.of("APPROVED", "REJECTED").contains(status), 400, "참여 처리 상태를 확인해주세요.");
    check(!status.equals("REJECTED") || !reason.isBlank(), 400, "반려 사유를 입력해주세요.");
    check(repo.decide(id, status, reason) == 1, 409, "이미 처리된 참여 신청입니다.");
  }

  public Map<String, Object> participations(
      Actor a, long program, String q, String status, int page, int size) {
    a.require("MANAGER");
    return repo.participations(a.id(), program, q, status, page, size);
  }

  public List<Map<String, Object>> professors() {
    return repo.professors();
  }

  public List<Map<String, Object>> eligible(Actor a) {
    a.require("STUDENT");
    return repo.eligible(a.id(), today().toString());
  }
}
