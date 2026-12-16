package kr.ac.swportal.common;

public class ApiException extends RuntimeException {
  public final int status;

  public ApiException(int status, String message) {
    super(message);
    this.status = status;
  }

  public static void check(boolean condition, int status, String message) {
    if (!condition) throw new ApiException(status, message);
  }
}
