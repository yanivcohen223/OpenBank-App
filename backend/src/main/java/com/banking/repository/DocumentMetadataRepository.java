package com.banking.repository;

import com.banking.model.DocumentMetadata;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DocumentMetadataRepository extends JpaRepository<DocumentMetadata, String> {
    List<DocumentMetadata> findByUserId(String userId);
}
