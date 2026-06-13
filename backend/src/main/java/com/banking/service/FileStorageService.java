package com.banking.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import jakarta.annotation.PostConstruct;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

/**
 * Cloudinary-backed file storage: uploads user documents and generated
 * PDFs, returning their public URLs. Configured via CLOUDINARY_URL.
 */
@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    @Value("${CLOUDINARY_URL:#{null}}")
    private String cloudinaryConnectionString;

    private Cloudinary cloudinary;

    @PostConstruct
    public void init() {
        if (this.cloudinaryConnectionString == null || this.cloudinaryConnectionString.isEmpty()) {
            // Fallback check
            this.cloudinaryConnectionString = System.getProperty("CLOUDINARY_URL");
        }

        if (this.cloudinaryConnectionString == null || this.cloudinaryConnectionString.isEmpty()) {
            log.warn("!!! WARNING: CLOUDINARY_URL IS STILL NULL !!!");
            // Do not throw exception, allow startup to continue for debugging
            return;
        }
        cloudinary = new Cloudinary(this.cloudinaryConnectionString);
        log.info("Cloudinary Service Ready");
    }

    public String uploadFile(MultipartFile file, String userId) {
        try {
            Map uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "resource_type", "auto",
                    "folder", "user_" + userId));
            return (String) uploadResult.get("secure_url");
        } catch (IOException e) {
            log.error("Failed to upload file to Cloudinary", e);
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
            log.error("Failed to upload bytes to Cloudinary", e);
            throw new RuntimeException("Failed to upload bytes to Cloudinary", e);
        }
    }
}
