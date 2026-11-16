package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.entity.UserPreference;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserPreferenceRepository extends JpaRepository<UserPreference, Long> {

    Optional<UserPreference> findByUser(User user);

    Optional<UserPreference> findByUserId(Long userId);

    void deleteByUser(User user);

    void deleteByUserId(Long userId);
}
