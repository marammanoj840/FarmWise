package com.farmwise.backend.calendar;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropCalendarRepository extends JpaRepository<CropCalendarEntity, UUID> {
    List<CropCalendarEntity> findByFarmerIdOrderBySowingStartAsc(UUID farmerId);

    List<CropCalendarEntity> findByFarmerIdAndFarmIdOrderBySowingStartAsc(UUID farmerId, UUID farmId);
}
