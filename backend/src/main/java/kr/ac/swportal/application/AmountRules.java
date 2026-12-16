package kr.ac.swportal.application;

import static kr.ac.swportal.common.ApiException.check;

import java.math.*;
import java.time.*;
import java.util.*;
import kr.ac.swportal.common.*;

public final class AmountRules {
  private static final Map<String, String> LABELS =
      Map.ofEntries(
          Map.entry("meeting_name", "회의명"),
          Map.entry("place", "회의 장소"),
          Map.entry("participants", "참석자 명단"),
          Map.entry("minutes", "회의 내용"),
          Map.entry("expert_name", "전문가 이름"),
          Map.entry("affiliation", "소속"),
          Map.entry("work", "활용 내용"),
          Map.entry("datetime", "활용 일시"),
          Map.entry("hours", "활용 시간"),
          Map.entry("name", "품목명"),
          Map.entry("software_name", "소프트웨어명"),
          Map.entry("usage", "사용 내용"),
          Map.entry("destination", "출장지"),
          Map.entry("travel_purpose", "출장 목적"),
          Map.entry("other_reason", "기타 비용 사유"));

  private AmountRules() {}

  static String text(Map<String, Object> d, String k) {
    return Objects.toString(d.get(k), "").trim();
  }

  static long number(Map<String, Object> d, String k) {
    String s = text(d, k);
    if (s.isEmpty()) return 0;
    try {
      return new BigDecimal(s).longValueExact();
    } catch (Exception e) {
      throw new ApiException(400, "수량과 금액은 정수로 입력해주세요.");
    }
  }

  static void required(Map<String, Object> d, String... keys) {
    for (var k : keys)
      check(!text(d, k).isBlank(), 400, LABELS.getOrDefault(k, k) + "을(를) 입력해주세요.");
  }

  public static long calculate(String type, Map<String, Object> d, long entered, boolean strict) {
    check(entered >= 0 && entered <= 100000000, 400, "신청 금액 범위를 확인해주세요.");
    long amount = entered;
    switch (type) {
      case "MEETING" -> {
        if (strict) {
          required(d, "meeting_name", "place", "participants", "minutes");
          long count = number(d, "attendee_count");
          long actual =
              Arrays.stream(text(d, "participants").split("[,\n]"))
                  .filter(s -> !s.isBlank())
                  .count();
          check(count > 0 && count <= 1000 && count == actual, 400, "참석 인원과 명단의 인원 수가 일치해야 합니다.");
        }
      }
      case "EXPERT" -> {
        if (strict) {
          required(d, "expert_name", "affiliation", "work", "datetime", "hours");
          LocalDateTime.parse(text(d, "datetime"));
          BigDecimal h = new BigDecimal(text(d, "hours"));
          check(
              h.signum() > 0 && h.compareTo(new BigDecimal("1000")) <= 0,
              400,
              "전문가 활용 시간을 확인해주세요.");
        }
      }
      case "MATERIAL", "OTHER" -> {
        amount = 0;
        Object raw = d.getOrDefault("items", List.of());
        check(raw instanceof List<?>, 400, "품목 목록 형식을 확인해주세요.");
        var items = (List<?>) raw;
        check(items.size() <= 100, 400, "품목은 100개까지 입력할 수 있습니다.");
        if (strict) check(!items.isEmpty(), 400, "품목을 입력해주세요.");
        for (Object rawItem : items) {
          check(rawItem instanceof Map<?, ?>, 400, "품목 형식을 확인해주세요.");
          @SuppressWarnings("unchecked")
          var item = (Map<String, Object>) rawItem;
          long qty = number(item, "quantity"), unit = number(item, "unit_price");
          check(
              qty >= 0 && qty <= 1000000 && unit >= 0 && unit <= 100000000,
              400,
              "품목 수량과 단가를 확인해주세요.");
          if (strict) {
            required(item, "name");
            check(qty > 0 && unit > 0, 400, "수량과 단가는 0보다 커야 합니다.");
          }
          amount = Math.addExact(amount, Math.multiplyExact(qty, unit));
        }
        if (strict && type.equals("OTHER")) required(d, "usage");
      }
      case "SOFTWARE" -> {
        long qty = number(d, "quantity"), unit = number(d, "unit_price");
        check(qty >= 0 && qty <= 1000000 && unit >= 0 && unit <= 100000000, 400, "수량과 단가를 확인해주세요.");
        amount = Math.multiplyExact(qty, unit);
        if (strict) {
          required(d, "software_name", "usage");
          check(qty > 0 && unit > 0, 400, "수량과 단가는 0보다 커야 합니다.");
        }
      }
      case "TRAVEL" -> {
        amount = 0;
        for (String key : List.of("transport", "lodging", "meals", "other")) {
          long n = number(d, key);
          check(n >= 0 && n <= 100000000, 400, "출장비는 0 이상의 금액이어야 합니다.");
          amount = Math.addExact(amount, n);
        }
        if (strict) {
          required(d, "destination", "travel_purpose");
          if (number(d, "other") > 0) required(d, "other_reason");
        }
      }
      default -> throw new ApiException(400, "지원금 유형을 확인해주세요.");
    }
    check(amount <= 100000000 && (!strict || amount > 0), 400, "신청 금액은 1원 이상 1억원 이하여야 합니다.");
    return amount;
  }
}
