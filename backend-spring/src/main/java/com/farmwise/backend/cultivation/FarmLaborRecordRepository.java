package com.farmwise.backend.cultivation;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmLaborRecordRepository extends JpaRepository<FarmLaborRecordEntity, UUID> {
    List<FarmLaborRecordEntity> findByFarmerIdOrderByWorkDateDesc(UUID farmerId);

    List<FarmLaborRecordEntity> findByFarmerIdAndFarmIdOrderByWorkDateDesc(UUID farmerId, UUID farmId);
}
