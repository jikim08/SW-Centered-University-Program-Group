package kr.ac.swportal.file;

import static kr.ac.swportal.common.ApiException.check;

import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import javax.imageio.ImageIO;
import kr.ac.swportal.common.ApiException;
import org.springframework.web.multipart.MultipartFile;

public final class ImageFiles {
  private static final int THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;
  private static final int THUMBNAIL_MAX_EDGE = 640;

  private ImageFiles() {}

  public record Thumbnail(String mime, byte[] data) {}

  static String mimeType(byte[] data) {
    if (data.length > 8 && data[0] == (byte) 137 && data[1] == 80 && data[2] == 78 && data[3] == 71)
      return "image/png";
    if (data.length > 3 && data[0] == (byte) 255 && data[1] == (byte) 216 && data[2] == (byte) 255)
      return "image/jpeg";
    return null;
  }

  static void validateDimensions(byte[] data) throws IOException {
    try (var in = ImageIO.createImageInputStream(new ByteArrayInputStream(data))) {
      var readers = ImageIO.getImageReaders(in);
      check(readers.hasNext(), 400, "읽을 수 없는 이미지입니다.");
      var reader = readers.next();
      try {
        reader.setInput(in);
        check(
            (long) reader.getWidth(0) * reader.getHeight(0) <= 20000000,
            400,
            "이미지 해상도가 너무 큽니다.");
      } finally {
        reader.dispose();
      }
    }
  }

  public static Thumbnail thumbnail(MultipartFile file) {
    check(
        !file.isEmpty() && file.getSize() <= THUMBNAIL_MAX_BYTES,
        400,
        "썸네일은 1바이트 이상 5MB 이하만 가능합니다.");
    try {
      byte[] data = file.getBytes();
      String mime = mimeType(data);
      check(mime != null, 400, "썸네일은 PNG 또는 JPEG 이미지만 등록할 수 있습니다.");
      validateDimensions(data);
      var original = ImageIO.read(new ByteArrayInputStream(data));
      check(original != null, 400, "읽을 수 없는 이미지입니다.");

      double scale = Math.min(
          1.0, (double) THUMBNAIL_MAX_EDGE / Math.max(original.getWidth(), original.getHeight()));
      int width = Math.max(1, (int) Math.round(original.getWidth() * scale));
      int height = Math.max(1, (int) Math.round(original.getHeight() * scale));
      boolean png = "image/png".equals(mime);
      var resized = new BufferedImage(
          width, height, png ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
      var graphics = resized.createGraphics();
      try {
        graphics.setRenderingHint(
            RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        graphics.drawImage(original, 0, 0, width, height, null);
      } finally {
        graphics.dispose();
      }
      var output = new ByteArrayOutputStream();
      ImageIO.write(resized, png ? "png" : "jpeg", output);
      return new Thumbnail(mime, output.toByteArray());
    } catch (IOException e) {
      throw new ApiException(400, "읽을 수 없는 썸네일 이미지입니다.");
    }
  }
}
