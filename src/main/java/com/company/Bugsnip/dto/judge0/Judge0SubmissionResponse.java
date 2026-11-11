package com.company.Bugsnip.dto.judge0;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class Judge0SubmissionResponse {

    private String token;

    @JsonProperty("status_id")
    private Integer statusId;

    private Map<String, Object> status;

    private String stdout;

    private String stderr;

    @JsonProperty("compile_output")
    private String compileOutput;

    private String time;

    private Object memory;

    public String getStatusDescription() {
        if (status != null && status.get("description") != null) {
            return String.valueOf(status.get("description"));
        }
        if (statusId != null) {
            return switch (statusId) {
                case 1 -> "In Queue";
                case 2 -> "Processing";
                case 3 -> "Accepted";
                case 4 -> "Wrong Answer";
                case 5 -> "Time Limit Exceeded";
                case 6 -> "Compilation Error";
                case 7, 8, 9, 10, 11, 12 -> "Runtime Error";
                case 13 -> "Internal Error";
                case 14 -> "Exec Format Error";
                default -> "Unknown Status (" + statusId + ")";
            };
        }
        return "Unknown Status";
    }

    public String getFormattedMemory() {
        if (memory == null) return null;
        try {
            double memKb = Double.parseDouble(String.valueOf(memory));
            if (memKb >= 1024) {
                return String.format("%.2f MB", memKb / 1024.0);
            }
            return String.format("%.0f KB", memKb);
        } catch (NumberFormatException e) {
            return String.valueOf(memory);
        }
    }

    public String getFormattedTime() {
        if (time == null) return null;
        try {
            double timeSec = Double.parseDouble(time);
            return String.format("%.3f s", timeSec);
        } catch (NumberFormatException e) {
            return time;
        }
    }
}

