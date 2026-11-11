package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.EmailVerificationCode;
import com.company.Bugsnip.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmailVerificationCodeRepository extends JpaRepository<EmailVerificationCode, Long> {

    Optional<EmailVerificationCode> findByUser(User user);

    Optional<EmailVerificationCode> findTopByUserOrderByCreatedAtDesc(User user);

    void deleteByUser(User user);
}
