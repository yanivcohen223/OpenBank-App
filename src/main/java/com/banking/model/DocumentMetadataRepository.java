package com.banking.model;

import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface DocumentMetadataRepository extends MongoRepository<DocumentMetadata, String> {
    List<DocumentMetadata> findByUserId(String userId);
}
