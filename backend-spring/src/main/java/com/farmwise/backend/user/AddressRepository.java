package com.farmwise.backend.user;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AddressRepository extends JpaRepository<AddressEntity, UUID> {
    List<AddressEntity> findByUserIdOrderByDefaultAddressDescCreatedAtDesc(UUID userId);
}
