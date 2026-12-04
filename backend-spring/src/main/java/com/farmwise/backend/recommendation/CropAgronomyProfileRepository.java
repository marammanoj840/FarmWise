package com.farmwise.backend.recommendation;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropAgronomyProfileRepository extends JpaRepository<CropAgronomyProfileEntity, UUID> {
    List<CropAgronomyProfileEntity> findAllByOrderByCropNameAsc();
}
