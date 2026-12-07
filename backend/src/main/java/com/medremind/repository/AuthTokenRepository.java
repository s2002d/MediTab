package com.medremind.repository;

import com.medremind.domain.AuthToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Optional;

public interface AuthTokenRepository extends JpaRepository<AuthToken, Long> {

    @Query("""
            SELECT t FROM AuthToken t
            JOIN FETCH t.account
            WHERE t.tokenHash = :tokenHash
              AND t.revokedAt IS NULL
              AND t.expiresAt > :now
            """)
    Optional<AuthToken> findActiveByTokenHash(String tokenHash, LocalDateTime now);
}
