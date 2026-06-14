package com.banking.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "documents")
public class DocumentMetadata {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;
    private String userId;
    private String fileName;
    private String fileType;
    private long fileSize;
    private String fileUrl;
    private LocalDateTime uploadedAt;

    public DocumentMetadata() {
    }

    public DocumentMetadata(String id, String userId, String fileName, String fileType, long fileSize,
            String fileUrl, LocalDateTime uploadedAt) {
        this.id = id;
        this.userId = userId;
        this.fileName = fileName;
        this.fileType = fileType;
        this.fileSize = fileSize;
        this.fileUrl = fileUrl;
        this.uploadedAt = uploadedAt;
    }

    public static DocumentMetadataBuilder builder() {
        return new DocumentMetadataBuilder();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getFileType() {
        return fileType;
    }

    public void setFileType(String fileType) {
        this.fileType = fileType;
    }

    public long getFileSize() {
        return fileSize;
    }

    public void setFileSize(long fileSize) {
        this.fileSize = fileSize;
    }

    public String getFileUrl() {
        return fileUrl;
    }

    public void setFileUrl(String fileUrl) {
        this.fileUrl = fileUrl;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }

    public void setUploadedAt(LocalDateTime uploadedAt) {
        this.uploadedAt = uploadedAt;
    }

    public static class DocumentMetadataBuilder {
        private String id;
        private String userId;
        private String fileName;
        private String fileType;
        private long fileSize;
        private String fileUrl;
        private LocalDateTime uploadedAt;

        DocumentMetadataBuilder() {
        }

        public DocumentMetadataBuilder id(String id) {
            this.id = id;
            return this;
        }

        public DocumentMetadataBuilder userId(String userId) {
            this.userId = userId;
            return this;
        }

        public DocumentMetadataBuilder fileName(String fileName) {
            this.fileName = fileName;
            return this;
        }

        public DocumentMetadataBuilder fileType(String fileType) {
            this.fileType = fileType;
            return this;
        }

        public DocumentMetadataBuilder fileSize(long fileSize) {
            this.fileSize = fileSize;
            return this;
        }

        public DocumentMetadataBuilder fileUrl(String fileUrl) {
            this.fileUrl = fileUrl;
            return this;
        }

        public DocumentMetadataBuilder uploadedAt(LocalDateTime uploadedAt) {
            this.uploadedAt = uploadedAt;
            return this;
        }

        public DocumentMetadata build() {
            return new DocumentMetadata(id, userId, fileName, fileType, fileSize, fileUrl, uploadedAt);
        }
    }
}
