package kr.ac.swportal.common;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class Store {
  public final JdbcTemplate jdbc;

  public Store(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public List<Map<String, Object>> list(String sql, Object... args) {
    return jdbc.queryForList(sql, args);
  }

  public Map<String, Object> one(String sql, Object... args) {
    var rows = list(sql, args);
    if (rows.isEmpty()) throw new ApiException(404, "대상을 찾을 수 없습니다.");
    return rows.getFirst();
  }

  public int run(String sql, Object... args) {
    return jdbc.update(sql, args);
  }

  public long id() {
    return jdbc.queryForObject("SELECT last_insert_rowid()", Long.class);
  }

  public long count(String sql, Object... args) {
    return jdbc.queryForObject(sql, Long.class, args);
  }

  public static long num(Map<String, Object> m, String key) {
    Object v = m.get(key);
    return v == null ? 0 : ((Number) v).longValue();
  }

  public static String str(Map<String, Object> m, String key) {
    return Objects.toString(m.get(key), "");
  }

  public Map<String, Object> page(
      String from, String where, List<Object> args, int page, int size) {
    ApiException.check(page >= 1 && size >= 1 && size <= 50, 400, "페이지 범위를 확인해주세요.");
    long total = count("SELECT count(*) " + from + where, args.toArray());
    var p = new ArrayList<>(args);
    p.add(size);
    p.add((page - 1) * size);
    return Map.of(
        "items",
        list("SELECT * " + from + where + " ORDER BY id DESC LIMIT ? OFFSET ?", p.toArray()),
        "total",
        total,
        "page",
        page,
        "size",
        size);
  }
}
