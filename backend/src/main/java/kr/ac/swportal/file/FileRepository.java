package kr.ac.swportal.file;

import java.util.*;
import kr.ac.swportal.auth.Actor;
import kr.ac.swportal.common.Store;
import org.springframework.stereotype.Repository;

@Repository
public class FileRepository {
  private final Store db;

  public FileRepository(Store db) {
    this.db = db;
  }

  public void create(String id, Actor a, String kind, String name, String mime, byte[] data) {
    db.run(
        "INSERT INTO files(id,owner_id,kind,name,mime,size,data) VALUES(?,?,?,?,?,?,?)",
        id,
        a.id(),
        kind,
        name,
        mime,
        data.length,
        data);
  }

  public Map<String, Object> get(String id) {
    return db.one("SELECT * FROM files WHERE id=?", id);
  }

  public void currentSignature(long professor, String file) {
    db.run(
        "INSERT INTO professor_profiles(professor_id,signature_file_id) VALUES(?,?) ON"
            + " CONFLICT(professor_id) DO UPDATE SET signature_file_id=excluded.signature_file_id",
        professor,
        file);
  }

  public Map<String, Object> profile(long id) {
    return db
        .list(
            "SELECT f.id,f.name,f.mime,f.size FROM files f JOIN professor_profiles p ON"
                + " p.signature_file_id=f.id WHERE p.professor_id=?",
            id)
        .stream()
        .findFirst()
        .orElse(Map.of());
  }

  public boolean permitted(Actor a, String file) {
    String access =
        "((?='STUDENT' AND a.student_id=?) OR (?='MANAGER' AND p.manager_id=? AND a.submitted_at IS"
            + " NOT NULL) OR (?='PROFESSOR' AND a.professor_id=? AND EXISTS(SELECT 1 FROM"
            + " application_history h WHERE h.application_id=a.id AND"
            + " h.event='SIGNATURE_REQUESTED')))";
    String sql =
        "SELECT count(*) FROM applications a JOIN programs p ON p.id=a.program_id WHERE"
            + " (EXISTS(SELECT 1 FROM file_grants g WHERE g.application_id=a.id AND g.file_id=?) OR"
            + " EXISTS(SELECT 1 FROM signatures s WHERE s.application_id=a.id AND s.file_id=?)) AND"
            + " "
            + access;
    return db.count(sql, file, file, a.role(), a.id(), a.role(), a.id(), a.role(), a.id()) > 0;
  }
}
