package kr.ac.swportal.application;

import java.util.*;
import kr.ac.swportal.auth.Actor;
import kr.ac.swportal.common.*;
import org.springframework.stereotype.Repository;

@Repository
public class ApplicationRepository {
  private final Store db;
  private final Json json;

  public ApplicationRepository(Store db, Json json) {
    this.db = db;
    this.json = json;
  }

  public Map<String, Object> get(long id) {
    return db.one(
        "SELECT a.*,u.name student_name,u.email student_email,u.student_number,u.department,p.title"
            + " program_title,p.manager_id,p.signature_required,p.end_date,pr.name professor_name"
            + " FROM applications a JOIN users u ON a.student_id=u.id JOIN programs p ON"
            + " a.program_id=p.id LEFT JOIN users pr ON a.professor_id=pr.id WHERE a.id=?",
        id);
  }

  public Map<String, Object> list(
      Actor a, String q, String status, boolean payments, int page, int size) {
    String where = " WHERE ";
    var args = new ArrayList<Object>();
    if (a.is("STUDENT")) {
      where += "student_id=?";
    } else if (a.is("PROFESSOR")) {
      where +=
          "professor_id=? AND EXISTS(SELECT 1 FROM application_history h WHERE"
              + " h.application_id=v.id AND h.event='SIGNATURE_REQUESTED')";
    } else {
      where += "manager_id=? AND submitted_at IS NOT NULL";
    }
    args.add(a.id());
    where += " AND (title LIKE ? OR student_name LIKE ? OR program_title LIKE ?)";
    for (int i = 0; i < 3; i++) args.add("%" + q + "%");
    if (!status.isBlank()) {
      where += " AND status=?";
      args.add(status);
    }
    if (payments) {
      where += " AND status IN ('APPROVED','PAYMENT_SCHEDULED','PAID')";
    }
    return db.page(
        "FROM (SELECT a.*,u.name student_name,p.title"
            + " program_title,p.manager_id,py.scheduled_date,py.scheduled_amount,py.paid_date,py.paid_amount"
            + " FROM applications a JOIN users u ON a.student_id=u.id JOIN programs p ON"
            + " a.program_id=p.id LEFT JOIN payments py ON py.application_id=a.id) v",
        where,
        args,
        page,
        size);
  }

  public boolean requested(long id) {
    return db.count(
            "SELECT count(*) FROM application_history WHERE application_id=? AND"
                + " event='SIGNATURE_REQUESTED'",
            id)
        > 0;
  }

  public boolean professor(long id) {
    return db.count("SELECT count(*) FROM users WHERE id=? AND role='PROFESSOR'", id) > 0;
  }

  public long create(long student, ApplicationInput r, long amount) {
    db.run(
        "INSERT INTO"
            + " applications(program_id,student_id,type,title,purpose,used_from,used_to,amount,details,professor_id)"
            + " VALUES(?,?,?,?,?,?,?,?,?,?)",
        r.program_id(),
        student,
        r.type(),
        r.title().trim(),
        r.purpose(),
        r.used_from(),
        r.used_to(),
        amount,
        json.write(r.details()),
        r.professor_id());
    return db.id();
  }

  public int edit(long id, int version, ApplicationInput r, long amount) {
    return db.run(
        "UPDATE applications SET"
            + " type=?,title=?,purpose=?,used_from=?,used_to=?,amount=?,details=?,professor_id=?,status='DRAFT',version=version+1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')"
            + " WHERE id=? AND version=? AND status IN"
            + " ('DRAFT','SIGNED','SIGNATURE_REJECTED','REJECTED')",
        r.type(),
        r.title().trim(),
        r.purpose(),
        r.used_from(),
        r.used_to(),
        amount,
        json.write(r.details()),
        r.professor_id(),
        id,
        version);
  }

  public void attachments(long id, long owner, List<String> ids) {
    db.run("DELETE FROM application_files WHERE application_id=?", id);
    for (String file : ids) {
      ApiException.check(
          db.count(
                  "SELECT count(*) FROM files WHERE id=? AND owner_id=? AND kind='EVIDENCE'",
                  file,
                  owner)
              == 1,
          403,
          "본인의 증빙자료만 첨부할 수 있습니다.");
      db.run("INSERT INTO application_files(application_id,file_id) VALUES(?,?)", id, file);
      db.run("INSERT OR IGNORE INTO file_grants(application_id,file_id) VALUES(?,?)", id, file);
    }
  }

  public List<Map<String, Object>> attachments(long id) {
    return db.list(
        "SELECT f.id,f.name,f.mime,f.size FROM files f JOIN application_files af ON af.file_id=f.id"
            + " WHERE af.application_id=?",
        id);
  }

  public void invalidate(long id) {
    db.run("UPDATE signatures SET valid=0 WHERE application_id=? AND valid=1", id);
  }

  public int transition(long id, int version, String from, String to) {
    return db.run(
        "UPDATE applications SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE"
            + " id=? AND status=? AND version=?",
        to, id, from, version);
  }

  public void history(
      long id,
      Actor a,
      String event,
      String from,
      String to,
      int version,
      String reason,
      Object content) {
    db.run(
        "INSERT INTO"
            + " application_history(application_id,actor_id,event,from_status,to_status,version,reason,content)"
            + " VALUES(?,?,?,?,?,?,?,?)",
        id,
        a.id(),
        event,
        from,
        to,
        version,
        reason,
        json.write(content));
  }

  public List<Map<String, Object>> history(long id) {
    return db.list(
        "SELECT h.*,u.name actor_name,u.role actor_role FROM application_history h JOIN users u ON"
            + " h.actor_id=u.id WHERE application_id=? ORDER BY h.id DESC",
        id);
  }

  public List<Map<String, Object>> signatures(long id) {
    return db.list(
        "SELECT s.*,u.name professor_name FROM signatures s JOIN users u ON s.professor_id=u.id"
            + " WHERE application_id=? ORDER BY s.id DESC",
        id);
  }

  public boolean validSignature(long id, int version, long professor) {
    return db.count(
            "SELECT count(*) FROM signatures WHERE application_id=? AND version=? AND"
                + " professor_id=? AND valid=1",
            id,
            version,
            professor)
        == 1;
  }

  public String signatureFile(long professor) {
    var r =
        db.list("SELECT signature_file_id FROM professor_profiles WHERE professor_id=?", professor);
    ApiException.check(!r.isEmpty(), 409, "먼저 서명 이미지를 등록해주세요.");
    return r.getFirst().get("signature_file_id").toString();
  }

  public void sign(long id, int version, long professor, String file) {
    db.run(
        "INSERT INTO signatures(application_id,version,professor_id,file_id) VALUES(?,?,?,?)",
        id,
        version,
        professor,
        file);
  }

  public void submit(long id, int version, Object content, Object rules) {
    db.run(
        "UPDATE applications SET"
            + " submitted_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),submitted_rules=? WHERE id=?",
        json.write(rules), id);
    db.run(
        "INSERT INTO application_revisions(application_id,version,content,rules) VALUES(?,?,?,?)",
        id,
        version,
        json.write(content),
        json.write(rules));
  }

  public List<Map<String, Object>> revisions(long id) {
    return db.list(
        "SELECT * FROM application_revisions WHERE application_id=? ORDER BY version DESC", id);
  }

  public Map<String, Object> payment(long id) {
    return db.list("SELECT * FROM payments WHERE application_id=?", id).stream()
        .findFirst()
        .orElse(null);
  }

  public void schedule(long id, String date, long amount, long actor) {
    db.run(
        "INSERT INTO payments(application_id,scheduled_date,scheduled_amount,updated_by)"
            + " VALUES(?,?,?,?)",
        id,
        date,
        amount,
        actor);
  }

  public int pay(long id, String date, long amount, long actor) {
    return db.run(
        "UPDATE payments SET paid_date=?,paid_amount=?,updated_by=? WHERE application_id=? AND"
            + " paid_date IS NULL",
        date,
        amount,
        actor,
        id);
  }

  public int delete(long id, int version) {
    return db.run(
        "DELETE FROM applications WHERE id=? AND version=? AND status='DRAFT' AND submitted_at IS"
            + " NULL",
        id,
        version);
  }
}
