package kr.ac.swportal.file;

import static kr.ac.swportal.common.ApiException.check;

import java.io.IOException;
import java.util.*;
import kr.ac.swportal.auth.Actor;
import kr.ac.swportal.common.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileService {
  private final FileRepository repo;

  public FileService(FileRepository repo) {
    this.repo = repo;
  }

  @Transactional
  public Map<String, Object> upload(Actor a, String kind, MultipartFile file) throws IOException {
    check(Set.of("SIGNATURE", "EVIDENCE").contains(kind), 400, "파일 종류를 확인해주세요.");
    a.require(kind.equals("SIGNATURE") ? "PROFESSOR" : "STUDENT");
    check(!file.isEmpty() && file.getSize() <= 10485760, 400, "파일은 1바이트 이상 10MB 이하만 가능합니다.");
    byte[] data = file.getBytes();
    String imageMime = ImageFiles.mimeType(data);
    boolean pdf =
        data.length > 5
            && new String(data, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-");
    check(
        imageMime != null || pdf && !kind.equals("SIGNATURE"),
        400,
        "PNG, JPEG, PDF만 가능합니다. 서명은 이미지로 등록해주세요.");
    if (imageMime != null) ImageFiles.validateDimensions(data);
    String mime = pdf ? "application/pdf" : imageMime;
    String id = UUID.randomUUID().toString();
    String name =
        Objects.toString(file.getOriginalFilename(), "첨부파일")
            .replace('\r', '_')
            .replace('\n', '_')
            .replace('/', '_')
            .replace('\\', '_');
    if (name.length() > 150) name = name.substring(name.length() - 150);
    repo.create(id, a, kind, name, mime, data);
    if (kind.equals("SIGNATURE")) repo.currentSignature(a.id(), id);
    return Map.of("id", id, "name", name, "mime", mime, "size", data.length);
  }

  public Map<String, Object> get(Actor a, String id) {
    var file = repo.get(id);
    check(Store.num(file, "owner_id") == a.id() || repo.permitted(a, id), 403, "파일을 열람할 권한이 없습니다.");
    return file;
  }

  public Map<String, Object> profile(Actor a) {
    a.require("PROFESSOR");
    return repo.profile(a.id());
  }
}
