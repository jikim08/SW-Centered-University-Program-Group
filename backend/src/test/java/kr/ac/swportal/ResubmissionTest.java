package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import java.util.List;
import kr.ac.swportal.program.ProgramService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:resubmission-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class ResubmissionTest extends WorkflowFixture {
  @Test
  void rejectionRequiresCorrectionAndResubmissionKeepsBothVersions() throws Exception {
    long id = draft();
    submitted(id);
    assertThatThrownBy(() -> apps.review(manager, id, 1, false, "금액 확인", ""))
        .hasMessageContaining("수정 요청");
    apps.review(manager, id, 1, false, "증빙 확인", "영수증을 보완해주세요");
    apps.save(student, id, input(1));
    assertThatThrownBy(() -> apps.submit(student, id, 2)).hasMessageContaining("서명");
    apps.requestSignature(student, id, 2);
    apps.sign(professor, id, 2, true, "");
    apps.submit(student, id, 2);
    assertThat(db.count("SELECT count(*) FROM application_revisions WHERE application_id=?", id))
        .isEqualTo(2);
    assertThat(
            db.count(
                "SELECT count(*) FROM application_history WHERE application_id=? AND"
                    + " event='REJECTED'",
                id))
        .isEqualTo(1);
  }

  @Test
  void endedProgramBlocksResubmissionButAllowsPreviouslySubmittedReview() throws Exception {
    long id = draft();
    submitted(id);
    long second = draft();
    submitted(second);
    apps.review(manager, id, 1, false, "보완", "보완 요청");
    endProgram();
    apps.save(student, id, input(1));
    assertThatThrownBy(() -> apps.requestSignature(student, id, 2)).hasMessageContaining("종료");
    assertThatThrownBy(() -> apps.submit(student, id, 2)).hasMessageContaining("종료");
    apps.review(manager, second, 1, true, "", "");
    apps.schedule(manager, second, 1, programs.today().toString(), 50000);
    apps.pay(manager, second, 1, programs.today().toString(), 50000);
    assertThat(status(second)).isEqualTo("PAID");
  }

  void endProgram() {
    programs.save(
        manager,
        program,
        new ProgramService.Input(
            "종료 사업",
            "종료",
            programs.today().minusDays(2).toString(),
            programs.today().minusDays(1).toString(),
            true,
            List.of(new ProgramService.TypeLimit("MEETING", 300000))));
  }
}
