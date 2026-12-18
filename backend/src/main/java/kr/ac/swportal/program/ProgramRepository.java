package kr.ac.swportal.program;

import java.util.*;
import kr.ac.swportal.common.*;
import kr.ac.swportal.file.ImageFiles.Thumbnail;
import org.springframework.stereotype.Repository;

@Repository
public class ProgramRepository {
  private static final String THUMBNAIL_FLAG =
      "EXISTS(SELECT 1 FROM program_thumbnails t WHERE t.program_id=p.id) has_thumbnail";

  private final Store db;

  public ProgramRepository(Store db) {
    this.db = db;
  }

  public Map<String, Object> get(long id) {
    return db.one(
        "SELECT p.*,u.name manager_name," + THUMBNAIL_FLAG
            + " FROM programs p JOIN users u ON u.id=p.manager_id WHERE p.id=?",
        id);
  }

  public Thumbnail thumbnail(long id) {
    var row = db.one("SELECT mime,data FROM program_thumbnails WHERE program_id=?", id);
    return new Thumbnail(Store.str(row, "mime"), (byte[]) row.get("data"));
  }

  public void saveThumbnail(long id, Thumbnail image) {
    db.run(
        "INSERT INTO program_thumbnails(program_id,mime,data) VALUES(?,?,?)"
            + " ON CONFLICT(program_id) DO UPDATE SET mime=excluded.mime,data=excluded.data",
        id, image.mime(), image.data());
  }

  public void deleteThumbnail(long id) {
    db.run("DELETE FROM program_thumbnails WHERE program_id=?", id);
  }

  public List<Map<String, Object>> types(long id) {
    return db.list(
        "SELECT type,max_amount FROM program_types WHERE program_id=? ORDER BY type", id);
  }

  public long create(long manager, ProgramService.Input r) {
    db.run(
        "INSERT INTO"
            + " programs(manager_id,title,description,recruitment_end,end_date,signature_required)"
            + " VALUES(?,?,?,?,?,?)",
        manager,
        r.title().trim(),
        r.description().trim(),
        r.recruitment_end(),
        r.end_date(),
        r.signature_required() ? 1 : 0);
    return db.id();
  }

  public void update(long id, ProgramService.Input r) {
    db.run(
        "UPDATE programs SET"
            + " title=?,description=?,recruitment_end=?,end_date=?,signature_required=? WHERE id=?",
        r.title().trim(),
        r.description().trim(),
        r.recruitment_end(),
        r.end_date(),
        r.signature_required() ? 1 : 0,
        id);
  }

  public void types(long id, List<ProgramService.TypeLimit> types) {
    db.run("DELETE FROM program_types WHERE program_id=?", id);
    for (var t : types)
      db.run(
          "INSERT INTO program_types(program_id,type,max_amount) VALUES(?,?,?)",
          id,
          t.type(),
          t.max_amount());
  }

  public Map<String, Object> list(
      long student, Long manager, String q, String status, String today, int page, int size) {
    var args = new ArrayList<Object>();
    String from =
        "FROM (SELECT p.*,u.name manager_name," + THUMBNAIL_FLAG
            + ",coalesce(e.status,'NONE') participation_status,CASE"
            + " WHEN p.end_date < ? THEN 'ENDED' WHEN p.recruitment_end < ? THEN 'CLOSED' ELSE"
            + " 'OPEN' END status FROM programs p JOIN users u ON u.id=p.manager_id LEFT JOIN"
            + " participations e ON e.program_id=p.id AND e.student_id=?) v";
    args.add(today);
    args.add(today);
    args.add(student);
    String where = " WHERE title LIKE ?";
    args.add("%" + q + "%");
    if (manager != null) {
      where += " AND manager_id=?";
      args.add(manager);
    }
    if (!status.isBlank()) {
      where += " AND status=?";
      args.add(status);
    }
    return db.page(from, where, args, page, size);
  }

  public void enroll(long program, long student) {
    db.run("INSERT INTO participations(program_id,student_id) VALUES(?,?)", program, student);
  }

  public String participation(long program, long student) {
    return db
        .list(
            "SELECT status FROM participations WHERE program_id=? AND student_id=?",
            program,
            student)
        .stream()
        .findFirst()
        .map(m -> m.get("status").toString())
        .orElse("NONE");
  }

  public Map<String, Object> participation(long id) {
    return db.one("SELECT * FROM participations WHERE id=?", id);
  }

  public int decide(long id, String status, String reason) {
    return db.run(
        "UPDATE participations SET"
            + " status=?,reason=?,decided_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND"
            + " status='PENDING'",
        status, reason, id);
  }

  public Map<String, Object> participations(
      long manager, long program, String q, String status, int page, int size) {
    var args = new ArrayList<Object>(List.of(manager, "%" + q + "%", "%" + q + "%"));
    String where = " WHERE manager_id=? AND (student_name LIKE ? OR student_number LIKE ?)";
    if (program > 0) {
      where += " AND program_id=?";
      args.add(program);
    }
    if (!status.isBlank()) {
      where += " AND status=?";
      args.add(status);
    }
    return db.page(
        "FROM (SELECT e.*,u.name student_name,u.student_number,u.department,p.title"
            + " program_title,p.manager_id FROM participations e JOIN users u ON e.student_id=u.id"
            + " JOIN programs p ON e.program_id=p.id) v",
        where,
        args,
        page,
        size);
  }

  public List<Map<String, Object>> professors() {
    return db.list("SELECT id,name,department FROM users WHERE role='PROFESSOR' ORDER BY name");
  }

  public List<Map<String, Object>> eligible(long student, String today) {
    return db.list(
        "SELECT p.* FROM programs p JOIN participations e ON e.program_id=p.id WHERE e.student_id=?"
            + " AND e.status='APPROVED' AND p.end_date>=? ORDER BY p.id DESC",
        student,
        today);
  }
}
