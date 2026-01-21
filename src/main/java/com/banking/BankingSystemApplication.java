package com.banking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

import io.github.cdimascio.dotenv.Dotenv;

@SpringBootApplication
@ComponentScan(basePackages = { "com.banking" })
public class BankingSystemApplication {

    public static void main(String[] args) {
        java.io.File env = new java.io.File(".env");
        if (!env.exists()) {
            System.out.println("WARNING: .env file not found in root directory!");
        }

        Dotenv dotenv = Dotenv.configure().ignoreIfMissing().load();
        dotenv.entries().forEach(entry -> {
            System.setProperty(entry.getKey(), entry.getValue());
        });

        System.out.println("Environment variables loaded from .env file.");
        System.out.println("Loaded CLOUDINARY_URL: " + System.getProperty("CLOUDINARY_URL"));

        SpringApplication.run(BankingSystemApplication.class, args);
        System.out.println("Backend Services Initialized: MongoDB Atlas & Cloudinary are ready.");
    }

}