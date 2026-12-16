package kr.ac.swportal;

import static org.assertj.core.api.Assertions.*;

import java.util.*;
import kr.ac.swportal.application.AmountRules;
import org.junit.jupiter.api.Test;

class AmountRulesTest {
  @Test
  void serverRecalculatesItemSoftwareAndTravelAmounts() {
    var items =
        Map.<String, Object>of(
            "items", List.of(Map.of("name", "센서", "quantity", 3, "unit_price", 12000)));
    assertThat(AmountRules.calculate("MATERIAL", items, 1, true)).isEqualTo(36000);
    var other = new HashMap<String, Object>(items);
    other.put("usage", "시제품 제작");
    assertThat(AmountRules.calculate("OTHER", other, 999, true)).isEqualTo(36000);
    assertThat(
            AmountRules.calculate(
                "SOFTWARE",
                Map.of("software_name", "IDE", "usage", "개발", "quantity", 4, "unit_price", 25000),
                1,
                true))
        .isEqualTo(100000);
    assertThat(
            AmountRules.calculate(
                "TRAVEL",
                Map.of(
                    "destination",
                    "서울",
                    "travel_purpose",
                    "산학 미팅",
                    "transport",
                    30000,
                    "lodging",
                    50000,
                    "meals",
                    20000,
                    "other",
                    10000,
                    "other_reason",
                    "현지 이동"),
                1,
                true))
        .isEqualTo(110000);
  }

  @Test
  void validatesExpertMeetingAndRejectsNegativeOrFractionalMoney() {
    assertThat(
            AmountRules.calculate(
                "EXPERT",
                Map.of(
                    "expert_name",
                    "전문가",
                    "affiliation",
                    "연구소",
                    "work",
                    "자문",
                    "datetime",
                    "2026-12-16T14:00",
                    "hours",
                    "1.5"),
                100000,
                true))
        .isEqualTo(100000);
    assertThatThrownBy(
            () ->
                AmountRules.calculate(
                    "MEETING",
                    Map.of(
                        "meeting_name",
                        "회의",
                        "place",
                        "학교",
                        "participants",
                        "가,나",
                        "minutes",
                        "논의",
                        "attendee_count",
                        3),
                    50000,
                    true))
        .hasMessageContaining("인원");
    assertThatThrownBy(() -> AmountRules.calculate("TRAVEL", Map.of("transport", -1), 0, false))
        .hasMessageContaining("0 이상");
    assertThatThrownBy(
            () ->
                AmountRules.calculate(
                    "MATERIAL",
                    Map.of(
                        "items",
                        List.of(Map.of("name", "센서", "quantity", "1.5", "unit_price", 5000))),
                    0,
                    true))
        .hasMessageContaining("정수");
    assertThatThrownBy(
            () ->
                AmountRules.calculate(
                    "TRAVEL",
                    Map.of("destination", "서울", "travel_purpose", "회의", "other", 100),
                    100,
                    true))
        .hasMessageContaining("기타 비용 사유");
  }
}
