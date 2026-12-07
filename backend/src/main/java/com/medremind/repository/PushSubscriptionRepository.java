package com.medremind.repository;

import com.medremind.domain.PushSubscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, Long> {
    List<PushSubscription> findAllByAccountId(Long accountId);
    Optional<PushSubscription> findByAccountIdAndEndpoint(Long accountId, String endpoint);
    void deleteByAccountIdAndEndpoint(Long accountId, String endpoint);
}
