package com.banking.service;

import com.banking.model.AuditLog;
import com.banking.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    @SuppressWarnings("null")
    public void log(String action, String username, String details) {
        AuditLog log = AuditLog.builder()
                .timestamp(LocalDateTime.now())
                .action(action)
                .username(username)
                .details(details)
                .build();
        auditLogRepository.save(log);
    }
}
