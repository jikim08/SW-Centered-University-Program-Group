package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import java.util.*;
import kr.ac.swportal.application.ApplicationInput;
import kr.ac.swportal.common.Json;
import kr.ac.swportal.program.ProgramService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:draft-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class DraftAndSnapshotTest extends WorkflowFixture {
  @Autowired Json json;

  @Test
  void onlyUnsubmittedDraftCanBeDeleted() throws Exception {
    long id = draft();
    apps.delete(student, id, 1);
    assertThat(db.count("SELECT count(*) FROM applications WHERE id=?", id)).isZero();
    long submitted = draft();
    submitted(submitted);
    assertThatThrownBy(() -> apps.delete(student, submitted, 1)).hasMessageContaining("임시저장본");
    apps.review(manager, submitted, 1, false, "수정", "보완");
    apps.save(student, submitted, input(1));
    assertThatThrownBy(() -> apps.delete(student, submitted, 2)).hasMessageContaining("임시저장본");
  }

  @Test
  void submittedRulesRemainImmutableAfterProgramChanges() throws Exception {
    long id = draft();
    submitted(id);
    programs.save(
        manager,
        program,
        new ProgramService.Input(
            "변경된 사업",
            "변경",
            programs.today().plusDays(1).toString(),
            programs.today().plusDays(2).toString(),
            false,
            List.of(new ProgramService.TypeLimit("MEETING", 100000))));
    var revision =
        db.one("SELECT rules,content FROM application_revisions WHERE application_id=?", id);
    assertThat(json.read(revision.get("rules").toString()).get("max_amount")).isEqualTo(300000);
    assertThat(json.read(revision.get("rules").toString()).get("signature_required")).isEqualTo(1);
    assertThat(json.read(revision.get("content").toString()).get("program_title"))
        .isEqualTo("통합 테스트 사업");
  }

  @Test
  void invalidEvidenceDuringSaveRollsBackVersionAndSignature() throws Exception {
    long id = draft();
    signed(id);
    var r = input(1);
    var bad =
        new ApplicationInput(
            r.program_id(),
            r.type(),
            r.title(),
            r.purpose(),
            r.used_from(),
            r.used_to(),
            r.amount(),
            r.details(),
            r.professor_id(),
            List.of("missing-file"),
            r.version());
    assertThatThrownBy(() -> apps.save(student, id, bad)).hasMessageContaining("본인의 증빙");
    assertThat(status(id)).isEqualTo("SIGNED");
    assertThat(db.count("SELECT version FROM applications WHERE id=?", id)).isEqualTo(1);
    assertThat(db.count("SELECT count(*) FROM signatures WHERE application_id=? AND valid=1", id))
        .isEqualTo(1);
  }
}
