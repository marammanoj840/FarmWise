package com.farmwise.backend.logistics;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryZoneRepository extends JpaRepository<DeliveryZoneEntity, UUID> {
    List<DeliveryZoneEntity> findByActiveTrueOrderByStateAscDistrictAsc();
}
