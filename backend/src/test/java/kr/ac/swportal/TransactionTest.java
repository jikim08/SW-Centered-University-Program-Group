package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import kr.ac.swportal.program.ProgramService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;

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

  @Test
  void programChangesRollBackWhenThumbnailSaveFails() throws Exception {
    var existing = programInput(true);
    var update = new ProgramService.Input(
        "수정된 사업명", existing.description(), existing.recruitment_end(), existing.end_date(),
        existing.signature_required(), existing.types());
    var data = new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(32, 16, BufferedImage.TYPE_INT_RGB), "png", data);
    var image = new MockMultipartFile("thumbnail", "preview.png", "image/png", data.toByteArray());
    db.run("CREATE TRIGGER fail_thumbnail BEFORE INSERT ON program_thumbnails"
        + " BEGIN SELECT RAISE(ABORT,'injected failure'); END");
    try {
      assertThatThrownBy(() -> programs.save(manager, program, update, image, false))
          .isInstanceOf(RuntimeException.class);
      assertThat(programs.detail(manager, program).get("title")).isEqualTo(existing.title());
      assertThat(programs.detail(manager, program).get("has_thumbnail")).isEqualTo(0);
    } finally {
      db.run("DROP TRIGGER fail_thumbnail");
    }
  }
}
