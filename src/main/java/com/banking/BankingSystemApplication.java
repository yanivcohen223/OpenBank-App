package com.banking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

import io.github.cdimascio.dotenv.Dotenv;

@SpringBootApplication
@ComponentScan(basePackages = { "com.banking" })
public class BankingSystemApplication {

    public static void main(String[] args) {
        System.out.println("Working Directory: " + System.getProperty("user.dir"));

        // 1. Load .env file
        Dotenv dotenv = Dotenv.configure().ignoreIfMissing().load();
        System.out.println("Variables loaded from .env: " + dotenv.entries().size());

        System.out.println("DEBUG: .env variables count: " + dotenv.entries().size());

        // 2. Inject into System Properties (Crucial for @Value resolution)
        dotenv.entries().forEach(entry -> {
            System.setProperty(entry.getKey(), entry.getValue());
        });

        // 3. Start Spring
        SpringApplication.run(BankingSystemApplication.class, args);
    }

}