package com.medremind.config;

import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.util.TimeZone;

@Configuration
public class JacksonAndTimeConfig {

    private final AppProperties appProperties;

    public JacksonAndTimeConfig(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @PostConstruct
    public void configureDefaultTimeZone() {
        TimeZone.setDefault(TimeZone.getTimeZone(appProperties.zoneId()));
    }

    @Bean
    public Clock appClock() {
        return Clock.system(appProperties.zoneId());
    }
}
