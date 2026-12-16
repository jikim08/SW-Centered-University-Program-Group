package kr.ac.swportal.common;

import java.time.*;
import java.util.*;
import kr.ac.swportal.auth.*;
import kr.ac.swportal.program.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@ConditionalOnProperty(name = "app.demo", havingValue = "true")
public class DemoSeeder implements ApplicationRunner {
  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final ProgramService programs;
  private final String password;

  public DemoSeeder(
      UserRepository users,
      PasswordEncoder encoder,
      ProgramService programs,
      @Value("${app.demo-password}") String password) {
    this.users = users;
    this.encoder = encoder;
    this.programs = programs;
    this.password = password;
  }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    ApiException.check(
        password.length() >= 8 && password.length() <= 64, 500, "DEMO_PASSWORD를 8~64자로 설정하세요.");
    seed("student@sw.ac.kr", "김학생", "STUDENT", "20260001");
    seed("professor@sw.ac.kr", "이교수", "PROFESSOR", null);
    long manager = seed("manager@sw.ac.kr", "박담당", "MANAGER", null);
    if (((Number) programs.list(new Actor(manager, "MANAGER"), "", "", 1, 1).get("total"))
            .intValue()
        == 0) {
      String close = programs.today().plusDays(30).toString(),
          end = programs.today().plusDays(90).toString();
      var limits =
          List.of(
              new ProgramService.TypeLimit("MEETING", 300000),
              new ProgramService.TypeLimit("EXPERT", 500000),
              new ProgramService.TypeLimit("MATERIAL", 1000000),
              new ProgramService.TypeLimit("SOFTWARE", 500000),
              new ProgramService.TypeLimit("TRAVEL", 800000),
              new ProgramService.TypeLimit("OTHER", 300000));
      programs.save(
          new Actor(manager, "MANAGER"),
          null,
          new ProgramService.Input(
              "SW 산학협력 프로젝트 지원",
              "학생 주도 산학협력 프로젝트의 회의, 재료 구입, 소프트웨어 이용 등 프로젝트 수행에 필요한 비용을 지원합니다. 참여 승인 후 지원금을 신청하세요.",
              close,
              end,
              true,
              limits));
      programs.save(
          new Actor(manager, "MANAGER"),
          null,
          new ProgramService.Input(
              "오픈소스 역량 강화 프로그램",
              "오픈소스 기여와 개발 역량 향상을 위한 활동을 지원합니다. 교수 서명 없이 지원금 신청서를 제출할 수 있습니다.",
              close,
              end,
              false,
              limits));
    }
  }

  private long seed(String email, String name, String role, String number) {
    return users
        .byEmail(email)
        .map(u -> Store.num(u, "id"))
        .orElseGet(
            () -> users.create(email, encoder.encode(password), name, role, number, "컴퓨터공학부"));
  }
}
