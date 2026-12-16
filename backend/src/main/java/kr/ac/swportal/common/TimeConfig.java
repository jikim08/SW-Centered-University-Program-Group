package kr.ac.swportal.common;
import org.springframework.context.annotation.*;
import java.time.*;
@Configuration
public class TimeConfig { @Bean Clock clock(){return Clock.system(ZoneId.of("Asia/Seoul"));} }
