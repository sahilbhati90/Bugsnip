package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.response.UserResponse;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        return UserResponse.fromEntity(user);
    }
}
