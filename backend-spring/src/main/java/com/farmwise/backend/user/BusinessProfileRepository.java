package com.farmwise.backend.user;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BusinessProfileRepository extends JpaRepository<BusinessProfileEntity, UUID> {
    Optional<BusinessProfileEntity> findByUserId(UUID userId);
}
