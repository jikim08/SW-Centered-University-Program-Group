package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import java.util.*;
import kr.ac.swportal.auth.*;
import kr.ac.swportal.common.*;
import kr.ac.swportal.program.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:program-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
@Transactional
class ProgramTest {
  @Autowired ProgramService programs;
  @Autowired UserRepository users;
  @Autowired Store db;
  Actor student, manager, other;

  @BeforeEach
  void init() {
    student =
        new Actor(users.create("s@test.kr", "hash", "학생", "STUDENT", "20260002", "SW"), "STUDENT");
    manager = new Actor(users.create("m@test.kr", "hash", "담당", "MANAGER", null, "SW"), "MANAGER");
    other =
        new Actor(users.create("m2@test.kr", "hash", "다른 담당", "MANAGER", null, "SW"), "MANAGER");
  }

  ProgramService.Input input(int close, int end) {
    return new ProgramService.Input(
        "테스트 사업",
        "설명",
        programs.today().plusDays(close).toString(),
        programs.today().plusDays(end).toString(),
        true,
        List.of(new ProgramService.TypeLimit("MEETING", 300000)));
  }

  @Test
  void createEnrollApproveAndPreventDuplicates() {
    long id = Store.num(programs.save(manager, null, input(1, 30)), "id");
    programs.enroll(student, id);
    assertThatThrownBy(() -> programs.enroll(student, id)).isInstanceOf(ApiException.class);
    long eid = db.count("SELECT id FROM participations WHERE program_id=?", id);
    assertThatThrownBy(() -> programs.decide(other, eid, "APPROVED", ""))
        .hasMessageContaining("담당");
    programs.decide(manager, eid, "APPROVED", "");
    assertThatThrownBy(() -> programs.decide(manager, eid, "APPROVED", ""))
        .hasMessageContaining("이미");
    assertThat(programs.detail(student, id).get("participation_status")).isEqualTo("APPROVED");
  }

  @Test
  void closeBlocksNewParticipationAndStudentsCannotCreatePrograms() {
    long id = Store.num(programs.save(manager, null, input(-1, 30)), "id");
    assertThatThrownBy(() -> programs.enroll(student, id)).hasMessageContaining("마감");
    assertThatThrownBy(() -> programs.save(student, null, input(1, 30))).hasMessageContaining("권한");
    assertThat(programs.list(student, "테스트", "CLOSED", 1, 8).get("total")).isEqualTo(1L);
  }

  @Test
  void eligibleProgramsRequireApprovedParticipation() {
    long id = Store.num(programs.save(manager, null, input(1, 30)), "id");
    programs.enroll(student, id);
    assertThat(programs.eligible(student)).isEmpty();
    programs.decide(
        manager, db.count("SELECT id FROM participations WHERE program_id=?", id), "APPROVED", "");
    assertThat(programs.eligible(student)).extracting(m -> m.get("id")).containsExactly((int) id);
  }
}
