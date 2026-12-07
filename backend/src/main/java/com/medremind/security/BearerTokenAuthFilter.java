package com.medremind.security;

import com.medremind.domain.Account;
import com.medremind.repository.AuthTokenRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class BearerTokenAuthFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final AuthTokenRepository authTokenRepository;
    private final Clock clock;

    public BearerTokenAuthFilter(AuthTokenRepository authTokenRepository, Clock clock) {
        this.authTokenRepository = authTokenRepository;
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            String rawToken = header.substring(BEARER_PREFIX.length()).trim();
            if (!rawToken.isEmpty()) {
                String hash = TokenHashUtil.sha256Hex(rawToken);
                authTokenRepository.findActiveByTokenHash(hash, LocalDateTime.now(clock))
                        .ifPresent(token -> {
                            Account account = token.getAccount();
                            AuthenticatedAccount principal = new AuthenticatedAccount(
                                    account.getId(),
                                    account.getEmail(),
                                    account.getFullName(),
                                    account.getAccountType()
                            );
                            var auth = new UsernamePasswordAuthenticationToken(
                                    principal,
                                    hash,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + account.getAccountType().name()))
                            );
                            SecurityContextHolder.getContext().setAuthentication(auth);
                        });
            }
        }
        filterChain.doFilter(request, response);
    }
}
