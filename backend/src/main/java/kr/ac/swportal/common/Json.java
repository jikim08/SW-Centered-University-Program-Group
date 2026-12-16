package kr.ac.swportal.common;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.stereotype.Component;
import java.util.Map;
@Component
public class Json {
 private final ObjectMapper mapper;
 public Json(ObjectMapper mapper){this.mapper=mapper;}
 public String write(Object o){try{return mapper.writeValueAsString(o);}catch(Exception e){throw new IllegalArgumentException("JSON",e);}}
 public Map<String,Object> read(String s){try{return mapper.readValue(s,new TypeReference<Map<String,Object>>(){});}catch(Exception e){throw new IllegalArgumentException("JSON",e);}}
}
