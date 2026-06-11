package com.banking.repository;

import com.banking.model.DocumentMetadata;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface DocumentMetadataRepository extends MongoRepository<DocumentMetadata, String> {
    List<DocumentMetadata> findByUserId(String userId);
}
