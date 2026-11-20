CREATE TABLE tutor_interactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    lesson_id BIGINT NOT NULL,
    node_id VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL,
    user_text TEXT NOT NULL,
    ai_response TEXT NULL,
    rubric_result TEXT NULL,
    outcome VARCHAR(30) NOT NULL,
    prompt_tokens INT NULL,
    output_tokens INT NULL,
    latency_ms BIGINT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tutor_interactions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_tutor_interactions_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE,
    INDEX idx_tutor_interactions_lookup (user_id, lesson_id, node_id, created_at),
    INDEX idx_tutor_interactions_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
