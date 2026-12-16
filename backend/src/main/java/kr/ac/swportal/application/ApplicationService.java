package kr.ac.swportal.application;

import static kr.ac.swportal.common.ApiException.check;

import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import kr.ac.swportal.common.*;
import kr.ac.swportal.program.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationService {

  public static final Set<String> EDITABLE =
      Set.of("DRAFT", "SIGNED", "SIGNATURE_REJECTED", "REJECTED");
  private final ApplicationRepository repo;
  private final ProgramRepository programs;
  private final ProgramService programService;
  private final Json json;

  public ApplicationService(
      ApplicationRepository repo,
      ProgramRepository programs,
      ProgramService programService,
      Json json) {
    this.repo = repo;
    this.programs = programs;
    this.programService = programService;
    this.json = json;
  }

  private int version(Map<String, Object> app) {
    return (int) Store.num(app, "version");
  }

  private void expected(Map<String, Object> app, int v) {
    check(version(app) == v, 409, "신청서가 변경되었습니다. 새로고침 후 다시 시도해주세요.");
  }

  private void student(Actor a, Map<String, Object> app) {
    a.require("STUDENT");
    check(Store.num(app, "student_id") == a.id(), 403, "본인 신청서만 처리할 수 있습니다.");
  }

  public void readable(Actor a, Map<String, Object> app) {
    boolean ok =
        a.is("STUDENT") && Store.num(app, "student_id") == a.id()
            || a.is("MANAGER")
                && Store.num(app, "manager_id") == a.id()
                && app.get("submitted_at") != null
            || a.is("PROFESSOR")
                && Store.num(app, "professor_id") == a.id()
                && repo.requested(Store.num(app, "id"));
    check(ok, 403, "신청서를 열람할 권한이 없습니다.");
  }

  public Map<String, Object> detail(Actor a, long id) {
    var app = repo.get(id);
    readable(a, app);
    app.put("details", json.read(app.get("details").toString()));
    app.put("evidence", repo.attachments(id));
    app.put("history", repo.history(id));
    app.put("signatures", repo.signatures(id));
    app.put("revisions", repo.revisions(id));
    app.put("payment", repo.payment(id));
    return app;
  }

  public Map<String, Object> list(
      Actor a, String q, String status, boolean payments, int page, int size) {
    return repo.list(a, q, status, payments, page, size);
  }

  private Map<String, Object> rules(long program, String type) {
    return programs.types(program).stream()
        .filter(t -> t.get("type").equals(type))
        .findFirst()
        .orElseThrow(() -> new ApiException(400, "이 사업에서 지원하지 않는 유형입니다."));
  }

  private long validate(ApplicationInput r, boolean strict, Map<String, Object> p) {
    check(json.write(r.details()).length() <= 30000, 400, "유형별 내용이 너무 깁니다.");
    check(r.title() != null && !r.title().isBlank(), 400, "제목을 입력해주세요.");
    if (r.professor_id() != null) check(repo.professor(r.professor_id()), 400, "담당 교수 정보를 확인해주세요.");
    long amount = AmountRules.calculate(r.type(), r.details(), r.amount(), strict);
    check(
        amount <= Store.num(rules(r.program_id(), r.type()), "max_amount"),
        400,
        "사업의 유형별 지원 한도를 초과했습니다.");
    if (!r.used_from().isBlank() && !r.used_to().isBlank())
      check(
          !LocalDate.parse(r.used_to()).isBefore(LocalDate.parse(r.used_from())),
          400,
          "사용 기간을 확인해주세요.");
    if (strict) {
      check(
          !r.purpose().isBlank() && !r.used_from().isBlank() && !r.used_to().isBlank(),
          400,
          "사용 목적과 기간을 입력해주세요.");
      LocalDate.parse(r.used_from());
      LocalDate.parse(r.used_to());
      check(!r.evidence_ids().isEmpty(), 400, "증빙자료를 첨부해주세요.");
      if (Store.num(p, "signature_required") == 1)
        check(r.professor_id() != null, 400, "담당 교수를 선택해주세요.");
    }
    return amount;
  }

  private ApplicationInput input(Map<String, Object> app) {
    return new ApplicationInput(
        Store.num(app, "program_id"),
        Store.str(app, "type"),
        Store.str(app, "title"),
        Store.str(app, "purpose"),
        Store.str(app, "used_from"),
        Store.str(app, "used_to"),
        Store.num(app, "amount"),
        json.read(Store.str(app, "details")),
        app.get("professor_id") == null ? null : Store.num(app, "professor_id"),
        repo.attachments(Store.num(app, "id")).stream().map(f -> f.get("id").toString()).toList(),
        version(app));
  }

  private Map<String, Object> actionable(Map<String, Object> app) {
    var p = programs.get(Store.num(app, "program_id"));
    check(!programService.ended(p), 409, "종료된 사업에는 신규 제출 또는 재제출할 수 없습니다.");
    check(
        programs
            .participation(Store.num(app, "program_id"), Store.num(app, "student_id"))
            .equals("APPROVED"),
        409,
        "사업 참여 승인 후 신청할 수 있습니다.");
    return p;
  }

  @Transactional
  public Map<String, Object> save(Actor a, Long id, ApplicationInput r) {
    a.require("STUDENT");
    boolean creating = id == null;
    var p = programs.get(r.program_id());
    check(
        programs.participation(r.program_id(), a.id()).equals("APPROVED"), 409, "사업 참여 승인이 필요합니다.");
    long amount = validate(r, false, p);
    String from = null;
    int v = 1;
    if (id == null) {
      check(!programService.ended(p), 409, "종료된 사업에는 신청서를 만들 수 없습니다.");
      id = repo.create(a.id(), r, amount);
    } else {
      var old = repo.get(id);
      student(a, old);
      expected(old, r.version());
      check(Store.num(old, "program_id") == r.program_id(), 400, "작성 후 사업은 변경할 수 없습니다.");
      from = Store.str(old, "status");
      check(EDITABLE.contains(from), 409, "현재 상태에서는 수정할 수 없습니다.");
      check(repo.edit(id, r.version(), r, amount) == 1, 409, "이미 변경된 신청서입니다.");
      repo.invalidate(id);
      v = r.version() + 1;
    }
    repo.attachments(id, a.id(), r.evidence_ids());
    repo.history(id, a, creating ? "CREATED" : "SAVED", from, "DRAFT", v, "", r);
    return detail(a, id);
  }

  @Transactional
  public void delete(Actor a, long id, int v) {
    var app = repo.get(id);
    student(a, app);
    expected(app, v);
    check(repo.delete(id, v) == 1, 409, "제출 이력이 없는 임시저장본만 삭제할 수 있습니다.");
  }

  private void transition(
      Actor a, Map<String, Object> app, String to, String event, String reason, Object content) {
    long id = Store.num(app, "id");
    String from = Store.str(app, "status");
    check(repo.transition(id, version(app), from, to) == 1, 409, "이미 처리되거나 변경된 신청서입니다.");
    repo.history(id, a, event, from, to, version(app), reason, content);
  }

  @Transactional
  public Map<String, Object> requestSignature(Actor a, long id, int v) {
    var app = repo.get(id);
    student(a, app);
    expected(app, v);
    check(
        Set.of("DRAFT", "SIGNATURE_REJECTED").contains(Store.str(app, "status")),
        409,
        "서명을 요청할 수 없는 상태입니다.");
    var p = actionable(app);
    check(Store.num(p, "signature_required") == 1, 400, "서명이 필요 없는 사업입니다.");
    validate(input(app), true, p);
    transition(a, app, "SIGNATURE_REQUESTED", "SIGNATURE_REQUESTED", "", input(app));
    return detail(a, id);
  }

  @Transactional
  public Map<String, Object> sign(Actor a, long id, int v, boolean accept, String reason) {
    a.require("PROFESSOR");
    var app = repo.get(id);
    check(Store.num(app, "professor_id") == a.id(), 403, "배정된 교수만 서명할 수 있습니다.");
    expected(app, v);
    check(Store.str(app, "status").equals("SIGNATURE_REQUESTED"), 409, "처리 가능한 서명 요청이 아닙니다.");
    if (accept) {
      String file = repo.signatureFile(a.id());
      repo.sign(id, v, a.id(), file);
      transition(a, app, "SIGNED", "SIGNED", "", Map.of("file_id", file, "version", v));
    } else {
      check(!reason.isBlank(), 400, "서명 거절 사유를 입력해주세요.");
      transition(a, app, "SIGNATURE_REJECTED", "SIGNATURE_REJECTED", reason, Map.of());
    }
    return detail(a, id);
  }

  @Transactional
  public Map<String, Object> submit(Actor a, long id, int v) {
    var app = repo.get(id);
    student(a, app);
    expected(app, v);
    check(
        Set.of("DRAFT", "SIGNED").contains(Store.str(app, "status")),
        409,
        "제출 가능한 상태가 아닙니다. 반려본은 먼저 수정·저장해주세요.");
    var p = actionable(app);
    validate(input(app), true, p);
    if (Store.num(p, "signature_required") == 1)
      check(
          repo.validSignature(id, v, Store.num(app, "professor_id")),
          409,
          "현재 신청서 버전에 대한 유효한 교수 서명이 필요합니다.");
    var snapshot = new LinkedHashMap<String, Object>(app);
    snapshot.put("evidence", repo.attachments(id));
    snapshot.put("signatures", repo.signatures(id));
    var applied =
        new LinkedHashMap<String, Object>(
            rules(Store.num(app, "program_id"), Store.str(app, "type")));
    applied.put("signature_required", p.get("signature_required"));
    applied.put("program_title", p.get("title"));
    applied.put("end_date", p.get("end_date"));
    transition(a, app, "SUBMITTED", "SUBMITTED", "", applied);
    repo.submit(id, v, snapshot, applied);
    return detail(a, id);
  }

  @Transactional
  public Map<String, Object> review(
      Actor a, long id, int v, boolean accept, String reason, String correction) {
    var app = repo.get(id);
    programService.owner(a, programs.get(Store.num(app, "program_id")));
    expected(app, v);
    check(Store.str(app, "status").equals("SUBMITTED"), 409, "최종 제출된 신청서만 심사할 수 있습니다.");
    if (!accept) check(!reason.isBlank() && !correction.isBlank(), 400, "반려 사유와 수정 요청을 모두 입력해주세요.");
    transition(
        a,
        app,
        accept ? "APPROVED" : "REJECTED",
        accept ? "APPROVED" : "REJECTED",
        reason,
        Map.of("correction", correction));
    return detail(a, id);
  }

  @Transactional
  public Map<String, Object> schedule(Actor a, long id, int v, String date, long amount) {
    var app = repo.get(id);
    programService.owner(a, programs.get(Store.num(app, "program_id")));
    expected(app, v);
    check(Store.str(app, "status").equals("APPROVED"), 409, "승인된 신청서에만 지급 일정을 등록할 수 있습니다.");
    LocalDate.parse(date);
    check(amount > 0 && amount <= Store.num(app, "amount"), 400, "예정 금액은 승인 금액 이하여야 합니다.");
    repo.schedule(id, date, amount, a.id());
    transition(
        a,
        app,
        "PAYMENT_SCHEDULED",
        "PAYMENT_SCHEDULED",
        "",
        Map.of("date", date, "amount", amount));
    return detail(a, id);
  }

  @Transactional
  public Map<String, Object> pay(Actor a, long id, int v, String date, long amount) {
    var app = repo.get(id);
    programService.owner(a, programs.get(Store.num(app, "program_id")));
    expected(app, v);
    check(
        Store.str(app, "status").equals("PAYMENT_SCHEDULED"), 409, "지급 예정 상태의 신청서만 지급 완료할 수 있습니다.");
    check(!LocalDate.parse(date).isAfter(programService.today()), 400, "실제 지급일은 미래일 수 없습니다.");
    var payment = repo.payment(id);
    check(
        amount > 0 && amount <= Store.num(payment, "scheduled_amount"),
        400,
        "실제 지급액은 지급 예정 금액 이하여야 합니다.");
    check(repo.pay(id, date, amount, a.id()) == 1, 409, "이미 지급 처리되었습니다.");
    transition(a, app, "PAID", "PAID", "", Map.of("date", date, "amount", amount));
    return detail(a, id);
  }
}
