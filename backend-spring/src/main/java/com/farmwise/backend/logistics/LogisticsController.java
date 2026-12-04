package com.farmwise.backend.logistics;

import com.farmwise.backend.logistics.LogisticsDtos.AssignDeliveryRequest;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryAssignmentResponse;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryProofRequest;
import com.farmwise.backend.logistics.LogisticsDtos.DeliveryZoneResponse;
import com.farmwise.backend.logistics.LogisticsDtos.UpdateDeliveryStatusRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Delivery & Logistics", description = "Telangana & regional delivery zones, dispatch assignments, live status history, and proof uploads")
public class LogisticsController {

    private final LogisticsService logisticsService;

    public LogisticsController(LogisticsService logisticsService) {
        this.logisticsService = logisticsService;
    }

    @GetMapping("/deliveries/zones")
    @Operation(summary = "List active delivery zones and estimated delivery hours")
    public ResponseEntity<List<DeliveryZoneResponse>> zones() {
        return ResponseEntity.ok(logisticsService.listZones());
    }

    @GetMapping("/deliveries/my-assignments")
    @PreAuthorize("hasAnyRole('DELIVERY_PARTNER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List deliveries assigned to the authenticated delivery partner")
    public ResponseEntity<List<DeliveryAssignmentResponse>> myAssignments() {
        return ResponseEntity.ok(logisticsService.listMyAssignments());
    }

    @GetMapping("/deliveries/order/{orderId}")
    @Operation(summary = "View delivery tracking & proofs for an accessible order")
    public ResponseEntity<List<DeliveryAssignmentResponse>> orderTracking(@PathVariable UUID orderId) {
        return ResponseEntity.ok(logisticsService.listByOrder(orderId));
    }

    @PatchMapping("/deliveries/assignments/{id}/status")
    @PreAuthorize("hasAnyRole('DELIVERY_PARTNER','FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update delivery dispatch status")
    public ResponseEntity<DeliveryAssignmentResponse> updateStatus(
            @PathVariable UUID id, @Valid @RequestBody UpdateDeliveryStatusRequest request) {
        return ResponseEntity.ok(logisticsService.updateStatus(id, request));
    }

    @PostMapping("/deliveries/assignments/{id}/proof")
    @PreAuthorize("hasAnyRole('DELIVERY_PARTNER','FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Attach delivery proof URL & mark delivery completed")
    public ResponseEntity<DeliveryAssignmentResponse> addProofJson(
            @PathVariable UUID id, @Valid @RequestBody DeliveryProofRequest request) {
        return ResponseEntity.ok(logisticsService.addProof(id, request));
    }

    @PostMapping(value = "/deliveries/assignments/{id}/proof-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('DELIVERY_PARTNER','FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Upload delivery proof image file and complete delivery")
    public ResponseEntity<DeliveryAssignmentResponse> uploadProofFile(
            @PathVariable UUID id,
            @RequestParam(required = false) String receiverName,
            @RequestParam(required = false) String notes,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(logisticsService.uploadProofFile(id, receiverName, notes, file));
    }

    @GetMapping("/admin/deliveries")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all delivery assignments across the platform")
    public ResponseEntity<List<DeliveryAssignmentResponse>> allDeliveries() {
        return ResponseEntity.ok(logisticsService.listAllAssignments());
    }

    @PostMapping("/admin/deliveries/assign")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Assign a delivery partner or dispatch record to a seller order")
    public ResponseEntity<DeliveryAssignmentResponse> assign(
            @Valid @RequestBody AssignDeliveryRequest request,
            HttpServletRequest servletRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(logisticsService.assignDelivery(request, servletRequest.getRemoteAddr()));
    }
}
