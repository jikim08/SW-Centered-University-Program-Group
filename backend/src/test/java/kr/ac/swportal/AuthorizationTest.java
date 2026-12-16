package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import kr.ac.swportal.common.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:authorization-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class AuthorizationTest extends WorkflowFixture {
  @Test
  void blocksForeignStudentsUnassignedProfessorsAndOtherManagers() throws Exception {
    long id = draft();
    assertThatThrownBy(() -> apps.detail(outsider, id)).isInstanceOf(ApiException.class);
    assertThatThrownBy(() -> apps.save(outsider, id, input(1))).isInstanceOf(ApiException.class);
    assertThatThrownBy(() -> apps.detail(manager, id)).hasMessageContaining("열람");
    uploadSignature();
    apps.requestSignature(student, id, 1);
    assertThatThrownBy(() -> apps.sign(otherProfessor, id, 1, true, "")).hasMessageContaining("배정");
    apps.sign(professor, id, 1, true, "");
    apps.submit(student, id, 1);
    assertThatThrownBy(() -> apps.review(otherManager, id, 1, true, "", ""))
        .hasMessageContaining("담당 사업");
  }

  @Test
  void evidenceRequiresOwnerOrAuthorizedApplicationLink() throws Exception {
    assertThatThrownBy(() -> files.get(outsider, evidence)).hasMessageContaining("권한");
    assertThatThrownBy(() -> files.get(manager, evidence)).hasMessageContaining("권한");
    long id = draft();
    apps.requestSignature(student, id, 1);
    assertThat(files.get(professor, evidence)).containsKey("data");
    uploadSignature();
    apps.sign(professor, id, 1, true, "");
    apps.submit(student, id, 1);
    assertThat(files.get(manager, evidence)).containsKey("data");
    assertThatThrownBy(() -> files.get(otherManager, evidence)).hasMessageContaining("권한");
  }
}
