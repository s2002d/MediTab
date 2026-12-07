package com.medremind.security;

import com.medremind.domain.AccountType;

public record AuthenticatedAccount(
        Long id,
        String email,
        String fullName,
        AccountType accountType
) {}
