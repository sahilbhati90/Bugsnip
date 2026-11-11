package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.PasswordResetCode;
import com.company.Bugsnip.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PasswordResetCodeRepository extends JpaRepository<PasswordResetCode, Long> {

    Optional<PasswordResetCode> findByUser(User user);

    void deleteByUser(User user);
}
