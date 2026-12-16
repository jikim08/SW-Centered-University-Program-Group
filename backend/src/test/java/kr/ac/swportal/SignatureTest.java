package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:signature-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class SignatureTest extends WorkflowFixture {
  @Test
  void editingSignedContentInvalidatesSignatureAndRejectsStaleVersion() throws Exception {
    long id = draft();
    signed(id);
    apps.save(student, id, input(1));
    assertThat(status(id)).isEqualTo("DRAFT");
    assertThat(db.count("SELECT count(*) FROM signatures WHERE application_id=? AND valid=1", id))
        .isZero();
    assertThatThrownBy(() -> apps.submit(student, id, 1)).hasMessageContaining("변경");
    assertThatThrownBy(() -> apps.submit(student, id, 2)).hasMessageContaining("유효한");
    apps.requestSignature(student, id, 2);
    apps.sign(professor, id, 2, true, "");
    apps.submit(student, id, 2);
    assertThat(status(id)).isEqualTo("SUBMITTED");
  }

  @Test
  void refusalRequiresReasonAndCanBeRequestedAgain() throws Exception {
    long id = draft();
    uploadSignature();
    apps.requestSignature(student, id, 1);
    assertThatThrownBy(() -> apps.sign(professor, id, 1, false, "")).hasMessageContaining("사유");
    apps.sign(professor, id, 1, false, "내용 보완");
    apps.save(student, id, input(1));
    apps.requestSignature(student, id, 2);
    apps.sign(professor, id, 2, true, "");
    assertThat(status(id)).isEqualTo("SIGNED");
  }

  @Test
  void replacingProfileImagePreservesOldSignedImage() throws Exception {
    long id = draft();
    signed(id);
    String original =
        db.one("SELECT file_id FROM signatures WHERE application_id=?", id)
            .get("file_id")
            .toString();
    String replacement = uploadSignature();
    assertThat(original).isNotEqualTo(replacement);
    assertThat(files.get(student, original)).containsKey("data");
    assertThat(db.one("SELECT file_id FROM signatures WHERE application_id=?", id).get("file_id"))
        .isEqualTo(original);
  }
}
