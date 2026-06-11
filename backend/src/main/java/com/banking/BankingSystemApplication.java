package com.banking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import io.github.cdimascio.dotenv.Dotenv;

// Note: no explicit @ComponentScan - @SpringBootApplication already scans
// this package, and an explicit one breaks test slices like @DataJpaTest.
@SpringBootApplication
public class BankingSystemApplication {

    public static void main(String[] args) {
        // 1. Load .env file
        Dotenv dotenv = Dotenv.configure().ignoreIfMissing().load();

        // 2. Inject into System Properties (Crucial for @Value resolution)
        dotenv.entries().forEach(entry -> {
            System.setProperty(entry.getKey(), entry.getValue());
        });

        // 3. Start Spring
        SpringApplication.run(BankingSystemApplication.class, args);
    }

}