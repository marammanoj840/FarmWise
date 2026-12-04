package com.farmwise.backend.user;

import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.user.UserDtos.AddressRequest;
import com.farmwise.backend.user.UserDtos.AddressResponse;
import com.farmwise.backend.user.UserDtos.BusinessProfileRequest;
import com.farmwise.backend.user.UserDtos.BusinessProfileResponse;
import com.farmwise.backend.user.UserDtos.ChangePasswordRequest;
import com.farmwise.backend.user.UserDtos.DeliveryPartnerProfileRequest;
import com.farmwise.backend.user.UserDtos.DeliveryPartnerProfileResponse;
import com.farmwise.backend.user.UserDtos.FarmerProfileResponse;
import com.farmwise.backend.user.UserDtos.FarmerProfileUpdateRequest;
import com.farmwise.backend.user.UserDtos.FullUserProfileResponse;
import com.farmwise.backend.user.UserDtos.PhoneVerificationRequest;
import com.farmwise.backend.user.UserDtos.SessionItem;
import com.farmwise.backend.user.UserDtos.UpdateProfileRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users & Profiles", description = "User profile, addresses, role storefronts, password updates, and session control")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me/profile")
    @Operation(summary = "Get full user profile")
    public ResponseEntity<FullUserProfileResponse> getMyProfile() {
        return ResponseEntity.ok(userService.getMyProfile());
    }

    @PutMapping("/me/profile")
    @Operation(summary = "Update full user profile and localization settings")
    public ResponseEntity<FullUserProfileResponse> updateMyProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateMyProfile(request));
    }

    @PutMapping("/me/password")
    @Operation(summary = "Change account password")
    public ResponseEntity<MessageResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest servletRequest) {
        return ResponseEntity.ok(userService.changePassword(request, servletRequest.getRemoteAddr()));
    }

    @PostMapping("/me/phone-otp")
    @Operation(summary = "Save phone number and dispatch verification OTP when SMS provider is configured")
    public ResponseEntity<MessageResponse> requestPhoneOtp(@Valid @RequestBody PhoneVerificationRequest request) {
        return ResponseEntity.ok(userService.requestPhoneOtp(request.phone()));
    }

    @PostMapping("/me/deactivate")
    @Operation(summary = "Deactivate own non-admin account and revoke all active sessions")
    public ResponseEntity<MessageResponse> deactivateSelf(HttpServletRequest servletRequest) {
        return ResponseEntity.ok(userService.deactivateMyAccount(servletRequest.getRemoteAddr()));
    }

    @GetMapping("/me/sessions")
    @Operation(summary = "List active refresh-token sessions")
    public ResponseEntity<List<SessionItem>> getActiveSessions() {
        return ResponseEntity.ok(userService.getActiveSessions());
    }

    @DeleteMapping("/me/sessions/{id}")
    @Operation(summary = "Revoke a specific session")
    public ResponseEntity<MessageResponse> revokeSession(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.revokeSession(id));
    }

    @DeleteMapping("/me/sessions")
    @Operation(summary = "Revoke all active sessions")
    public ResponseEntity<MessageResponse> revokeAllSessions() {
        return ResponseEntity.ok(userService.revokeAllSessions());
    }

    @GetMapping("/me/addresses")
    @Operation(summary = "List saved delivery/farm addresses")
    public ResponseEntity<List<AddressResponse>> listAddresses() {
        return ResponseEntity.ok(userService.listAddresses());
    }

    @PostMapping("/me/addresses")
    @Operation(summary = "Add a new address")
    public ResponseEntity<AddressResponse> createAddress(@Valid @RequestBody AddressRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createAddress(request));
    }

    @PutMapping("/me/addresses/{id}")
    @Operation(summary = "Update an existing address")
    public ResponseEntity<AddressResponse> updateAddress(
            @PathVariable UUID id,
            @Valid @RequestBody AddressRequest request) {
        return ResponseEntity.ok(userService.updateAddress(id, request));
    }

    @DeleteMapping("/me/addresses/{id}")
    @Operation(summary = "Delete an address")
    public ResponseEntity<MessageResponse> deleteAddress(@PathVariable UUID id) {
        return ResponseEntity.ok(userService.deleteAddress(id));
    }

    @GetMapping("/me/farmer-profile")
    @Operation(summary = "Get or initialize farmer storefront profile")
    public ResponseEntity<FarmerProfileResponse> getMyFarmerProfile() {
        return ResponseEntity.ok(userService.getOrCreateFarmerProfile());
    }

    @PutMapping("/me/farmer-profile")
    @Operation(summary = "Update farmer storefront profile & verification doc")
    public ResponseEntity<FarmerProfileResponse> updateMyFarmerProfile(
            @Valid @RequestBody FarmerProfileUpdateRequest request) {
        return ResponseEntity.ok(userService.updateFarmerProfile(request));
    }

    @GetMapping("/me/business-profile")
    @Operation(summary = "Get or initialize wholesale buyer business profile")
    public ResponseEntity<BusinessProfileResponse> getMyBusinessProfile() {
        return ResponseEntity.ok(userService.getOrCreateBusinessProfile());
    }

    @PutMapping("/me/business-profile")
    @Operation(summary = "Update wholesale buyer business profile")
    public ResponseEntity<BusinessProfileResponse> updateMyBusinessProfile(
            @Valid @RequestBody BusinessProfileRequest request) {
        return ResponseEntity.ok(userService.updateBusinessProfile(request));
    }

    @GetMapping("/me/delivery-profile")
    @Operation(summary = "Get or initialize delivery partner profile")
    public ResponseEntity<DeliveryPartnerProfileResponse> getMyDeliveryProfile() {
        return ResponseEntity.ok(userService.getOrCreateDeliveryPartnerProfile());
    }

    @PutMapping("/me/delivery-profile")
    @Operation(summary = "Update delivery partner profile")
    public ResponseEntity<DeliveryPartnerProfileResponse> updateMyDeliveryProfile(
            @Valid @RequestBody DeliveryPartnerProfileRequest request) {
        return ResponseEntity.ok(userService.updateDeliveryPartnerProfile(request));
    }
}
