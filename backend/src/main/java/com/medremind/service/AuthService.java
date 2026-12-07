package com.medremind.service;

import com.medremind.config.AppProperties;
import com.medremind.domain.Account;
import com.medremind.domain.AuthToken;
import com.medremind.dto.AuthDtos.*;
import com.medremind.exception.ApiException;
import com.medremind.repository.AccountRepository;
import com.medremind.repository.AuthTokenRepository;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.security.TokenHashUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;

@Service
public class AuthService {

    private final AccountRepository accountRepository;
    private final AuthTokenRepository authTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;
    private final Clock clock;

    public AuthService(
            AccountRepository accountRepository,
            AuthTokenRepository authTokenRepository,
            PasswordEncoder passwordEncoder,
            AppProperties appProperties,
            Clock clock
    ) {
        this.accountRepository = accountRepository;
        this.authTokenRepository = authTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.appProperties = appProperties;
        this.clock = clock;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (accountRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        LocalDateTime now = LocalDateTime.now(clock);
        Account account = new Account();
        account.setEmail(normalizedEmail);
        account.setFullName(request.fullName().trim());
        account.setPasswordHash(passwordEncoder.encode(request.password()));
        account.setAccountType(request.accountType());
        account.setCreatedAt(now);
        account.setUpdatedAt(now);
        Account saved = accountRepository.save(account);

        String rawToken = issueToken(saved, now);
        return new AuthResponse(rawToken, toResponse(saved));
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Account account = accountRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), account.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        LocalDateTime now = LocalDateTime.now(clock);
        String rawToken = issueToken(account, now);
        return new AuthResponse(rawToken, toResponse(account));
    }

    @Transactional
    public void logout(String tokenHash) {
        if (tokenHash == null || tokenHash.isBlank()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(clock);
        authTokenRepository.findActiveByTokenHash(tokenHash, now)
                .ifPresent(token -> {
                    token.setRevokedAt(now);
                    authTokenRepository.save(token);
                });
    }

    public AccountResponse currentAccount(AuthenticatedAccount principal) {
        return new AccountResponse(principal.id(), principal.email(), principal.fullName(), principal.accountType());
    }

    private String issueToken(Account account, LocalDateTime now) {
        String rawToken = TokenHashUtil.generateOpaqueToken();
        AuthToken token = new AuthToken();
        token.setAccount(account);
        token.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        token.setCreatedAt(now);
        token.setExpiresAt(now.plusDays(Math.max(1, appProperties.tokenTtlDays())));
        authTokenRepository.save(token);
        return rawToken;
    }

    private AccountResponse toResponse(Account account) {
        return new AccountResponse(account.getId(), account.getEmail(), account.getFullName(), account.getAccountType());
    }
}
