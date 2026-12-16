package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:workflow-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class WorkflowTest extends WorkflowFixture {
  @Test
  void studentProfessorManagerAndPaymentHappyPath() throws Exception {
    long id = draft();
    signed(id);
    assertThat(status(id)).isEqualTo("SIGNED");
    assertThat(db.count("SELECT count(*) FROM application_revisions WHERE application_id=?", id))
        .isZero();
    apps.submit(student, id, 1);
    apps.review(manager, id, 1, true, "", "");
    apps.schedule(manager, id, 1, programs.today().plusDays(5).toString(), 45000);
    apps.pay(manager, id, 1, programs.today().toString(), 45000);
    assertThat(status(id)).isEqualTo("PAID");
    assertThat(apps.detail(student, id).get("payment")).isNotNull();
    assertThat(db.count("SELECT count(*) FROM application_revisions WHERE application_id=?", id))
        .isEqualTo(1);
  }

  @Test
  void cannotSubmitWithoutCurrentSignature() {
    long id = draft();
    assertThatThrownBy(() -> apps.submit(student, id, 1)).hasMessageContaining("유효한 교수 서명");
    assertThat(status(id)).isEqualTo("DRAFT");
  }

  @Test
  void noSignatureProgramCanSubmitDirectly() {
    programs.save(manager, program, programInput(false));
    long id = draft();
    assertThat(apps.submit(student, id, 1).get("status")).isEqualTo("SUBMITTED");
  }
}
