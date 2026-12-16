package kr.ac.swportal.file;

import static kr.ac.swportal.common.ApiException.check;

import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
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
    String mime;
    boolean png =
        data.length > 8 && data[0] == (byte) 137 && data[1] == 80 && data[2] == 78 && data[3] == 71;
    boolean jpeg =
        data.length > 3 && data[0] == (byte) 255 && data[1] == (byte) 216 && data[2] == (byte) 255;
    boolean pdf =
        data.length > 5
            && new String(data, 0, 5, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-");
    check(
        png || jpeg || pdf && !kind.equals("SIGNATURE"),
        400,
        "PNG, JPEG, PDF만 가능합니다. 서명은 이미지로 등록해주세요.");
    mime = png ? "image/png" : jpeg ? "image/jpeg" : "application/pdf";
    if (!pdf) {
      try (var in = ImageIO.createImageInputStream(new ByteArrayInputStream(data))) {
        var readers = ImageIO.getImageReaders(in);
        check(readers.hasNext(), 400, "읽을 수 없는 이미지입니다.");
        var reader = readers.next();
        try {
          reader.setInput(in);
          check(
              (long) reader.getWidth(0) * reader.getHeight(0) <= 20000000, 400, "이미지 해상도가 너무 큽니다.");
        } finally {
          reader.dispose();
        }
      }
    }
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
