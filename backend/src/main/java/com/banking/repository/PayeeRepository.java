package com.banking.repository;

import com.banking.model.Payee;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PayeeRepository extends JpaRepository<Payee, Long> {
    List<Payee> findByUserId(Long userId);
}
