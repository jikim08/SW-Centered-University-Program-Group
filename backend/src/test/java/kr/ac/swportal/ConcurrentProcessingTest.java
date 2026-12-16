package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(
    properties = {
      "app.jwt-secret=test-only-secret-with-at-least-32-bytes-long",
      "spring.datasource.url=jdbc:sqlite:file:concurrent-test?mode=memory&cache=shared&foreign_keys=on",
      "app.demo=false",
      "logging.level.root=WARN"
    })
class ConcurrentProcessingTest extends WorkflowFixture {
  @Test
  void simultaneousApprovalsAndPaymentsOnlySucceedOnce() throws Exception {
    long id = draft();
    submitted(id);
    assertOne(() -> apps.review(manager, id, 1, true, "", ""));
    apps.schedule(manager, id, 1, programs.today().toString(), 50000);
    assertOne(() -> apps.pay(manager, id, 1, programs.today().toString(), 50000));
    assertThat(
            db.count(
                "SELECT count(*) FROM application_history WHERE application_id=? AND event='PAID'",
                id))
        .isEqualTo(1);
  }

  void assertOne(Runnable action) throws Exception {
    try (var pool = Executors.newFixedThreadPool(2)) {
      var gate = new CountDownLatch(1);
      Callable<Boolean> work =
          () -> {
            gate.await();
            try {
              action.run();
              return true;
            } catch (RuntimeException e) {
              return false;
            }
          };
      var a = pool.submit(work);
      var b = pool.submit(work);
      gate.countDown();
      assertThat(List.of(a.get(10, TimeUnit.SECONDS), b.get(10, TimeUnit.SECONDS)))
          .containsExactlyInAnyOrder(true, false);
    }
  }
}
