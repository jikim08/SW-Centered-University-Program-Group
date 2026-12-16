package kr.ac.swportal.auth;

import kr.ac.swportal.common.ApiException;

public record Actor(long id, String role) {
  public void require(String expected) {
    ApiException.check(role.equals(expected), 403, "이 기능에 접근할 권한이 없습니다.");
  }

  public boolean is(String expected) {
    return role.equals(expected);
  }
}
