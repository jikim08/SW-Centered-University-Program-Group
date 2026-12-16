package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:upload-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class UploadValidationTest extends WorkflowFixture {
  @Test
  void rejectsHtmlDisguisedAsImageAndPdfSignatures() {
    assertThatThrownBy(
            () ->
                files.upload(
                    student,
                    "EVIDENCE",
                    new MockMultipartFile(
                        "file",
                        "receipt.png",
                        "image/png",
                        "<script>alert(1)</script>".getBytes())))
        .hasMessageContaining("PNG");
    assertThatThrownBy(
            () ->
                files.upload(
                    professor,
                    "SIGNATURE",
                    new MockMultipartFile(
                        "file", "signature.pdf", "application/pdf", "%PDF-1.4 test".getBytes())))
        .hasMessageContaining("서명은 이미지");
  }

  @Test
  void preventsStudentSignatureRegistrationAndCleansFilename() throws Exception {
    assertThatThrownBy(
            () ->
                files.upload(
                    student,
                    "SIGNATURE",
                    new MockMultipartFile("file", "test.png", "image/png", new byte[] {1})))
        .hasMessageContaining("권한");
    var f =
        files.upload(
            student,
            "EVIDENCE",
            new MockMultipartFile(
                "file", "../영수증.pdf", "application/pdf", "%PDF-1.4 test".getBytes()));
    assertThat(f.get("name").toString()).doesNotContain("/");
  }
}
