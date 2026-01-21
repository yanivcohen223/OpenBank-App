package com.banking.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import jakarta.annotation.PostConstruct;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
public class FileStorageService {

    @Value("${CLOUDINARY_URL:#{null}}")
    private String cloudinaryUrl;

    private Cloudinary cloudinary;

    @PostConstruct
    public void init() {
        // Fallback or double-check with System properties if injection failed
        if (cloudinaryUrl == null || cloudinaryUrl.isEmpty()) {
            cloudinaryUrl = System.getProperty("CLOUDINARY_URL");
        }

        if (cloudinaryUrl == null || cloudinaryUrl.isEmpty()) {
            throw new RuntimeException(
                    "CLOUDINARY_URL is missing! Please check your .env file or Environment Variables.");
        }
        cloudinary = new Cloudinary(cloudinaryUrl);
        System.out.println("Cloudinary Service Initialized");
    }

    public String uploadFile(MultipartFile file, String userId) {
        try {
            Map uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "resource_type", "auto",
                    "folder", "user_" + userId));
            return (String) uploadResult.get("secure_url");
        } catch (IOException e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to upload file to Cloudinary", e);
        }
    }

    // Helper for PDF upload
    public String uploadBytes(byte[] content, String fileName, String contentType) {
        try {
            Map uploadResult = cloudinary.uploader().upload(content, ObjectUtils.asMap(
                    "resource_type", "auto",
                    "public_id", fileName,
                    "folder", "statements"));
            return (String) uploadResult.get("secure_url");
        } catch (IOException e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to upload bytes to Cloudinary", e);
        }
    }
}
