package com.company.Bugsnip.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RunCodeRequest {

    @NotBlank(message = "Language is required")
    private String language;

    @NotBlank(message = "Source code is required")
    @Size(max = 65536, message = "Source code exceeds the maximum allowed size of 64 KB")
    private String sourceCode;
}

