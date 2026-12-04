package com.farmwise.backend.user;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {
    }

    public record FullUserProfileResponse(
            UUID userId,
            String email,
            String fullName,
            String phone,
            boolean phoneVerified,
            String primaryRole,
            List<String> roles,
            boolean active,
            boolean emailVerified,
            boolean mustChangePassword,
            OffsetDateTime lastLoginAt,
            String avatarUrl,
            String bio,
            String addressLine,
            String villageOrCity,
            String district,
            String state,
            String country,
            String postalCode,
            String preferredLanguage,
            String preferredCurrency,
            Integer farmExperienceYears) {
    }

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @Size(max = 32) String phone,
            @Size(max = 500) String avatarUrl,
            @Size(max = 2000) String bio,
            @Size(max = 255) String addressLine,
            @Size(max = 120) String villageOrCity,
            @Size(max = 120) String district,
            @Size(max = 120) String state,
            @Size(max = 100) String country,
            @Size(max = 20) String postalCode,
            @Size(max = 16) String preferredLanguage,
            @Size(max = 8) String preferredCurrency,
            @Min(0) @Max(80) Integer farmExperienceYears) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 100) String newPassword) {
    }

    public record SessionItem(
            UUID id,
            String userAgent,
            String ipAddress,
            OffsetDateTime createdAt,
            OffsetDateTime expiresAt) {
    }

    public record AddressRequest(
            @Size(max = 60) String label,
            @NotBlank @Size(max = 120) String recipientName,
            @NotBlank @Size(max = 32) String phone,
            @NotBlank @Size(max = 255) String addressLine,
            @Size(max = 120) String villageOrMandal,
            @NotBlank @Size(max = 120) String district,
            @NotBlank @Size(max = 120) String state,
            @NotBlank @Size(max = 20) String postalCode,
            @Size(max = 100) String country,
            Double latitude,
            Double longitude,
            boolean defaultAddress) {
    }

    public record AddressResponse(
            UUID id,
            String label,
            String recipientName,
            String phone,
            String addressLine,
            String villageOrMandal,
            String district,
            String state,
            String postalCode,
            String country,
            Double latitude,
            Double longitude,
            boolean defaultAddress) {
    }

    public record FarmerProfileUpdateRequest(
            @NotBlank @Size(max = 160) String farmBrandName,
            @Size(max = 240) String tagline,
            @Size(max = 3000) String bio,
            @Size(max = 120) String village,
            @Size(max = 120) String mandal,
            @Size(max = 120) String district,
            @Size(max = 120) String state,
            @Size(max = 255) String farmingPractices,
            @Size(max = 500) String bannerImageUrl,
            @Size(max = 500) String verificationDocumentUrl,
            boolean supportsFarmerDelivery,
            boolean supportsFarmgatePickup) {
    }

    public record FarmerProfileResponse(
            UUID id,
            UUID userId,
            String farmerName,
            String farmBrandName,
            String storefrontSlug,
            String tagline,
            String bio,
            String village,
            String mandal,
            String district,
            String state,
            String farmingPractices,
            String bannerImageUrl,
            String verificationStatus,
            boolean verified,
            boolean organicCertified,
            boolean supportsFarmerDelivery,
            boolean supportsFarmgatePickup,
            double avgRating,
            int reviewCount,
            OffsetDateTime createdAt) {
    }

    public record BusinessProfileRequest(
            @NotBlank @Size(max = 180) String businessName,
            @NotBlank @Size(max = 60) String businessType,
            @Size(max = 32) String gstin,
            @Size(max = 40) String fssaiLicense,
            @Size(max = 120) String contactPerson,
            @Size(max = 120) String city,
            @Size(max = 120) String district,
            @NotBlank @Size(max = 120) String state) {
    }

    public record BusinessProfileResponse(
            UUID id,
            UUID userId,
            String businessName,
            String businessType,
            String gstin,
            String fssaiLicense,
            String contactPerson,
            String city,
            String district,
            String state,
            String verificationStatus) {
    }

    public record DeliveryPartnerProfileRequest(
            @NotBlank @Size(max = 60) String vehicleType,
            @Size(max = 40) String vehicleNumber,
            @NotBlank @Size(max = 500) String serviceDistricts,
            @Size(max = 120) String city,
            @NotBlank @Size(max = 120) String state,
            boolean available) {
    }

    public record DeliveryPartnerProfileResponse(
            UUID id,
            UUID userId,
            String partnerName,
            String vehicleType,
            String vehicleNumber,
            String serviceDistricts,
            String city,
            String state,
            String verificationStatus,
            boolean available,
            int completedDeliveries) {
    }

    public record PhoneVerificationRequest(@NotBlank @Size(max = 32) String phone) {
    }
}
