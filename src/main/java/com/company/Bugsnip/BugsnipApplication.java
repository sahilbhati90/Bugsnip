package com.company.Bugsnip;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class BugsnipApplication {

	@Bean
	public ObjectMapper objectMapper() {
		return new ObjectMapper();
	}

	static {
		loadEnv();
	}

	public static void main(String[] args) {
		loadEnv();
		SpringApplication.run(BugsnipApplication.class, args);
		System.out.println("Application Started");
	}

	private static void loadEnv() {
		java.nio.file.Path envPath = java.nio.file.Path.of(".env");
		if (java.nio.file.Files.exists(envPath)) {
			try {
				java.util.List<String> lines = java.nio.file.Files.readAllLines(envPath);
				for (String line : lines) {
					String trimmed = line.trim();
					if (trimmed.isEmpty() || trimmed.startsWith("#")) {
						continue;
					}
					int eqIdx = trimmed.indexOf('=');
					if (eqIdx > 0) {
						String key = trimmed.substring(0, eqIdx).trim();
						String value = trimmed.substring(eqIdx + 1).trim();
						if ((value.startsWith("\"") && value.endsWith("\"")) ||
								(value.startsWith("'") && value.endsWith("'"))) {
							value = value.substring(1, value.length() - 1);
						}
						// Only populate if not already set by OS environment or JVM system properties
						if (System.getenv(key) == null && System.getProperty(key) == null) {
							System.setProperty(key, value);
						}
					}
				}
			} catch (Exception e) {
				System.err.println("Notice: Could not load .env file: " + e.getMessage());
			}
		}
	}

}
