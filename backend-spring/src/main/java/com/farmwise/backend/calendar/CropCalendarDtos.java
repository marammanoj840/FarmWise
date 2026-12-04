package com.farmwise.backend.calendar;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class CropCalendarDtos {

    private CropCalendarDtos() {
    }

    public record CalendarMilestone(
            String stage,
            LocalDate targetDate,
            String activity,
            boolean completed) {
    }

    public record CropCalendarRequest(
            UUID farmId,
            @NotBlank @Size(max = 120) String cropName,
            @NotBlank @Size(max = 40) String season,
            @NotNull LocalDate sowingStart,
            @NotNull LocalDate sowingEnd,
            @NotNull LocalDate expectedHarvestStart,
            @NotNull LocalDate expectedHarvestEnd,
            List<CalendarMilestone> milestones,
            @Size(max = 32) String status,
            @Size(max = 2000) String notes) {
    }

    public record CropCalendarResponse(
            UUID id,
            UUID farmId,
            String cropName,
            String season,
            LocalDate sowingStart,
            LocalDate sowingEnd,
            LocalDate expectedHarvestStart,
            LocalDate expectedHarvestEnd,
            List<CalendarMilestone> milestones,
            String status,
            String notes,
            OffsetDateTime createdAt) {
    }
}
