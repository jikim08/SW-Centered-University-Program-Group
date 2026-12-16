package kr.ac.swportal;

import java.util.*;
import kr.ac.swportal.application.*;
import kr.ac.swportal.auth.*;
import kr.ac.swportal.common.*;
import kr.ac.swportal.file.*;
import kr.ac.swportal.program.*;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;

abstract class WorkflowFixture {
  @Autowired ApplicationService apps;
  @Autowired ProgramService programs;
  @Autowired UserRepository users;
  @Autowired FileService files;
  @Autowired Store db;
  Actor student, professor, manager, outsider, otherProfessor, otherManager;
  long program;
  String evidence;

  @BeforeEach
  void seed() throws Exception {
    String key = UUID.randomUUID().toString();
    student = actor(key + "s", "STUDENT");
    professor = actor(key + "p", "PROFESSOR");
    manager = actor(key + "m", "MANAGER");
    outsider = actor(key + "o", "STUDENT");
    otherProfessor = actor(key + "p2", "PROFESSOR");
    otherManager = actor(key + "m2", "MANAGER");
    program = Store.num(programs.save(manager, null, programInput(true)), "id");
    programs.enroll(student, program);
    long participation =
        db.count(
            "SELECT id FROM participations WHERE program_id=? AND student_id=?",
            program,
            student.id());
    programs.decide(manager, participation, "APPROVED", "");
    evidence =
        files
            .upload(
                student,
                "EVIDENCE",
                new MockMultipartFile(
                    "file", "영수증.pdf", "application/pdf", "%PDF-1.4 test receipt".getBytes()))
            .get("id")
            .toString();
  }

  Actor actor(String key, String role) {
    return new Actor(
        users.create(
            key + "@test.kr", "hash", role, role, role.equals("STUDENT") ? key : null, "컴퓨터공학부"),
        role);
  }

  ProgramService.Input programInput(boolean signature) {
    return new ProgramService.Input(
        "통합 테스트 사업",
        "테스트",
        programs.today().plusDays(10).toString(),
        programs.today().plusDays(20).toString(),
        signature,
        List.of(new ProgramService.TypeLimit("MEETING", 300000)));
  }

  ApplicationInput input(int version) {
    return new ApplicationInput(
        program,
        "MEETING",
        "프로젝트 기획 회의",
        "산학 프로젝트 요구사항 검토",
        programs.today().toString(),
        programs.today().toString(),
        50000,
        Map.of(
            "meeting_name",
            "기획 회의",
            "place",
            "공학관",
            "attendee_count",
            2,
            "participants",
            "김학생,이학생",
            "minutes",
            "기능 정의"),
        professor.id(),
        List.of(evidence),
        version);
  }

  long draft() {
    return Store.num(apps.save(student, null, input(1)), "id");
  }

  String uploadSignature() throws Exception {
    return files
        .upload(
            professor,
            "SIGNATURE",
            new MockMultipartFile(
                "file",
                "signature.png",
                "image/png",
                Base64.getDecoder()
                    .decode(
                        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5xkAAAAASUVORK5CYII=")))
        .get("id")
        .toString();
  }

  void signed(long id) throws Exception {
    uploadSignature();
    apps.requestSignature(student, id, 1);
    apps.sign(professor, id, 1, true, "");
  }

  void submitted(long id) throws Exception {
    signed(id);
    apps.submit(student, id, 1);
  }

  void approved(long id) throws Exception {
    submitted(id);
    apps.review(manager, id, 1, true, "", "");
  }

  String status(long id) {
    return db.one("SELECT status FROM applications WHERE id=?", id).get("status").toString();
  }
}
