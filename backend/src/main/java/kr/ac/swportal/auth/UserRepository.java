package kr.ac.swportal.auth;

import java.util.*;
import kr.ac.swportal.common.Store;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {
  private final Store db;

  public UserRepository(Store db) {
    this.db = db;
  }

  public Optional<Map<String, Object>> byEmail(String email) {
    return db.list("SELECT * FROM users WHERE email=?", email).stream().findFirst();
  }

  public Map<String, Object> byId(long id) {
    return db.one("SELECT id,email,name,role,student_number,department FROM users WHERE id=?", id);
  }

  public long create(
      String email, String hash, String name, String role, String student, String dept) {
    db.run(
        "INSERT INTO users(email,password_hash,name,role,student_number,department)"
            + " VALUES(?,?,?,?,?,?)",
        email,
        hash,
        name,
        role,
        student,
        dept);
    return db.id();
  }
}
