package com.farmwise.backend.calendar;

import com.farmwise.backend.calendar.CropCalendarDtos.CalendarMilestone;
import com.farmwise.backend.calendar.CropCalendarDtos.CropCalendarRequest;
import com.farmwise.backend.calendar.CropCalendarDtos.CropCalendarResponse;
import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.exception.BusinessValidationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.farm.FarmService;
import com.farmwise.backend.security.SecurityUtils;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class CropCalendarService {

    private final CropCalendarRepository calendarRepository;
    private final FarmService farmService;
    private final ObjectMapper objectMapper;
    private final Clock utcClock;

    public CropCalendarService(
            CropCalendarRepository calendarRepository,
            FarmService farmService,
            ObjectMapper objectMapper,
            Clock utcClock) {
        this.calendarRepository = calendarRepository;
        this.farmService = farmService;
        this.objectMapper = objectMapper;
        this.utcClock = utcClock;
    }

    @Transactional(readOnly = true)
    public List<CropCalendarResponse> list(UUID farmId) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        List<CropCalendarEntity> rows = farmId != null
                ? calendarRepository.findByFarmerIdAndFarmIdOrderBySowingStartAsc(farmerId, farmId)
                : calendarRepository.findByFarmerIdOrderBySowingStartAsc(farmerId);
        return rows.stream().map(this::toResponse).toList();
    }

    @Transactional
    public CropCalendarResponse create(CropCalendarRequest req) {
        UUID farmerId = SecurityUtils.requireCurrentUserId();
        if (req.farmId() != null) {
            farmService.requireOwnedFarm(req.farmId());
        }
        if (req.expectedHarvestStart().isBefore(req.sowingStart())) {
            throw new BusinessValidationException("Expected harvest start date cannot precede sowing start date.");
        }
        List<CalendarMilestone> milestones = (req.milestones() != null && !req.milestones().isEmpty())
                ? req.milestones()
                : buildDefaultMilestones(req.sowingStart(), req.expectedHarvestStart(), req.cropName().trim());

        CropCalendarEntity entity = new CropCalendarEntity();
        entity.setFarmerId(farmerId);
        entity.setFarmId(req.farmId());
        entity.setCropName(req.cropName().trim());
        entity.setSeason(req.season().trim().toUpperCase());
        entity.setSowingStart(req.sowingStart());
        entity.setSowingEnd(req.sowingEnd());
        entity.setExpectedHarvestStart(req.expectedHarvestStart());
        entity.setExpectedHarvestEnd(req.expectedHarvestEnd());
        entity.setMilestonesJson(writeJson(milestones));
        entity.setStatus(req.status() != null && !req.status().isBlank()
                ? req.status().trim().toUpperCase()
                : "PLANNED");
        entity.setNotes(req.notes());
        return toResponse(calendarRepository.save(entity));
    }

    @Transactional
    public CropCalendarResponse updateStatus(UUID id, String status) {
        CropCalendarEntity entity = calendarRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop calendar entry not found."));
        SecurityUtils.assertOwnerOrAdmin(entity.getFarmerId(), "crop calendar");
        entity.setStatus(status.trim().toUpperCase());
        return toResponse(calendarRepository.save(entity));
    }

    @Transactional
    public MessageResponse delete(UUID id) {
        CropCalendarEntity entity = calendarRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop calendar entry not found."));
        SecurityUtils.assertOwnerOrAdmin(entity.getFarmerId(), "crop calendar");
        calendarRepository.delete(entity);
        return new MessageResponse("Crop calendar entry deleted.", OffsetDateTime.now(utcClock));
    }

    private List<CalendarMilestone> buildDefaultMilestones(LocalDate sowing, LocalDate harvest, String cropName) {
        long days = Math.max(30, ChronoUnit.DAYS.between(sowing, harvest));
        return List.of(
                new CalendarMilestone("LAND_PREPARATION", sowing.minusDays(7), "Field tillage & basal nutrition prep for " + cropName, false),
                new CalendarMilestone("SOWING", sowing, "Sowing / Transplanting window opens", false),
                new CalendarMilestone("VEGETATIVE_CARE", sowing.plusDays(days / 3), "Top dressing, weeding & early pest scouting", false),
                new CalendarMilestone("FLOWERING_STAGE", sowing.plusDays((days * 2) / 3), "Moisture & bloom/fruit-set monitoring", false),
                new CalendarMilestone("HARVEST", harvest, "Physiological maturity check & harvest logistics", false));
    }

    private CropCalendarResponse toResponse(CropCalendarEntity e) {
        return new CropCalendarResponse(
                e.getId(), e.getFarmId(), e.getCropName(), e.getSeason(),
                e.getSowingStart(), e.getSowingEnd(), e.getExpectedHarvestStart(), e.getExpectedHarvestEnd(),
                readJson(e.getMilestonesJson()), e.getStatus(), e.getNotes(), e.getCreatedAt());
    }

    private String writeJson(List<CalendarMilestone> milestones) {
        try {
            return objectMapper.writeValueAsString(milestones);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private List<CalendarMilestone> readJson(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }
}
