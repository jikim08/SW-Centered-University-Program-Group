package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:transaction-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class TransactionTest extends WorkflowFixture {
  @Test
  void duplicateReviewScheduleAndPaymentAreRejected() throws Exception {
    long id = draft();
    approved(id);
    assertThatThrownBy(() -> apps.review(manager, id, 1, true, "", ""))
        .hasMessageContaining("최종 제출");
    apps.schedule(manager, id, 1, programs.today().toString(), 50000);
    assertThatThrownBy(() -> apps.schedule(manager, id, 1, programs.today().toString(), 50000))
        .hasMessageContaining("승인");
    apps.pay(manager, id, 1, programs.today().toString(), 50000);
    assertThatThrownBy(() -> apps.pay(manager, id, 1, programs.today().toString(), 50000))
        .hasMessageContaining("지급 예정");
    assertThat(db.count("SELECT count(*) FROM payments WHERE application_id=?", id)).isEqualTo(1);
  }

  @Test
  void paymentAndStatusRollBackWhenHistoryInsertFails() throws Exception {
    long id = draft();
    approved(id);
    db.run(
        "CREATE TRIGGER fail_history BEFORE INSERT ON application_history WHEN"
            + " NEW.event='PAYMENT_SCHEDULED' BEGIN SELECT RAISE(ABORT,'injected failure'); END");
    try {
      assertThatThrownBy(() -> apps.schedule(manager, id, 1, programs.today().toString(), 50000))
          .isInstanceOf(RuntimeException.class);
      assertThat(status(id)).isEqualTo("APPROVED");
      assertThat(db.count("SELECT count(*) FROM payments WHERE application_id=?", id)).isZero();
    } finally {
      db.run("DROP TRIGGER fail_history");
    }
  }

  @Test
  void signatureAndStatusRollBackWhenHistoryInsertFails() throws Exception {
    long id = draft();
    uploadSignature();
    apps.requestSignature(student, id, 1);
    db.run(
        "CREATE TRIGGER fail_sign BEFORE INSERT ON application_history WHEN NEW.event='SIGNED'"
            + " BEGIN SELECT RAISE(ABORT,'injected failure'); END");
    try {
      assertThatThrownBy(() -> apps.sign(professor, id, 1, true, ""))
          .isInstanceOf(RuntimeException.class);
      assertThat(status(id)).isEqualTo("SIGNATURE_REQUESTED");
      assertThat(db.count("SELECT count(*) FROM signatures WHERE application_id=?", id)).isZero();
    } finally {
      db.run("DROP TRIGGER fail_sign");
    }
  }
}
