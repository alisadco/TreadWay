package com.treadbay.backend;

import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest
@Import(TestDatabase.class)
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

	@Test
	void mainStartsTheApp() {
		String[] args = {"--some-option"};
		try (var spring = mockStatic(SpringApplication.class)) {
			BackendApplication.main(args);
			spring.verify(() -> SpringApplication.run(BackendApplication.class, args));
		}
	}

}
