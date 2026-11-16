package com.company.Bugsnip.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserPreference {

    public static final String DEFAULT_PREFERRED_LANGUAGE = "python";
    public static final int DEFAULT_FONT_SIZE = 14;
    public static final int DEFAULT_TAB_SIZE = 4;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Builder.Default
    @Column(name = "preferred_language", nullable = false, length = 50)
    private String preferredLanguage = DEFAULT_PREFERRED_LANGUAGE;

    @Builder.Default
    @Column(name = "editor_font_size", nullable = false)
    private Integer editorFontSize = DEFAULT_FONT_SIZE;

    @Builder.Default
    @Column(name = "tab_size", nullable = false)
    private Integer tabSize = DEFAULT_TAB_SIZE;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
