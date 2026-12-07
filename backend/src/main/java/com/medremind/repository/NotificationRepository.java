package com.medremind.repository;

import com.medremind.domain.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop100ByAccountIdOrderByIdDesc(Long accountId);
    Optional<Notification> findByIdAndAccountId(Long id, Long accountId);
    long countByAccountIdAndReadFalse(Long accountId);

    @Modifying
    @Query("UPDATE Notification n SET n.read = true WHERE n.account.id = :accountId AND n.read = false")
    int markAllReadByAccountId(Long accountId);

    List<Notification> findAllByAccountIdOrderByIdDesc(Long accountId);
}
