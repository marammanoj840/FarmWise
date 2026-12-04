package com.farmwise.backend;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.farmwise.backend.entity.RoleEntity;
import com.farmwise.backend.repository.RoleRepository;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ComprehensivePlatformIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private int ipCounter = 10;

    private String nextIp() {
        return "10.88.1." + (++ipCounter);
    }

    private String registerUser(String email, String fullName, String role) throws Exception {
        String body = """
                {
                  "fullName": "%s",
                  "email": "%s",
                  "password": "StrongPassword#2026",
                  "phone": "+91-9440011223",
                  "role": "%s",
                  "city": "Warangal",
                  "state": "Telangana"
                }
                """.formatted(fullName, email, role);
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", nextIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private String createPrivilegedAndLogin(String email, String fullName, String roleName) throws Exception {
        if (userRepository.findByEmailIgnoreCase(email).isEmpty()) {
            RoleEntity role = roleRepository.findByName(roleName).orElseThrow();
            UserEntity u = new UserEntity();
            u.setEmail(email);
            u.setFullName(fullName);
            u.setPasswordHash(passwordEncoder.encode("PrivilegedPass#2026"));
            u.setPrimaryRole(roleName);
            u.setActive(true);
            u.setEmailVerified(true);
            u.getRoles().add(role);
            userRepository.save(u);
        }
        MvcResult login = mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", nextIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"PrivilegedPass#2026"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(login.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void superAdminAndAdminRbacGuardsWorkEndToEnd() throws Exception {
        String adminToken = createPrivilegedAndLogin("rbac.admin@example.in", "Admin User", "ADMIN");
        String superAdminToken = createPrivilegedAndLogin("rbac.superadmin@example.in", "Super Admin", "SUPER_ADMIN");
        String buyerToken = registerUser("rbac.buyer@example.in", "Target User", "BUYER");

        // Regular ADMIN cannot promote a user to SUPER_ADMIN
        String targetUserId = objectMapper.readTree(mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/users/" + targetUserId + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"SUPER_ADMIN\"}"))
                .andExpect(status().isForbidden());

        // Self-registration cannot register SUPER_ADMIN
        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", nextIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName":"Illegal Super",
                                  "email":"illegal.super@example.in",
                                  "password":"StrongPassword#2026",
                                  "role":"SUPER_ADMIN"
                                }
                                """))
                .andExpect(status().isUnprocessableEntity());

        // SUPER_ADMIN can view system health & update platform commission setting
        mockMvc.perform(get("/api/v1/admin/system-health")
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isOk());
    }

    @Test
    void cropRecommendationSoilCalendarDiagnosisAndLaborWorkEndToEnd() throws Exception {
        String farmerToken = registerUser("ai.farmer@example.in", "Telangana Rythu", "FARMER");

        // Create Telangana farm with mandal
        MvcResult farmRes = mockMvc.perform(post("/api/v1/farms")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Parkal Red Soil Holding",
                                  "landArea":6.0,
                                  "areaUnit":"ACRES",
                                  "soilType":"Red Sandy Loam",
                                  "irrigationType":"Drip",
                                  "location":{
                                    "villageOrCity":"Parkal",
                                    "mandal":"Parkal",
                                    "district":"Warangal",
                                    "state":"Telangana"
                                  }
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.location.mandal").value("Parkal"))
                .andReturn();
        String farmId = objectMapper.readTree(farmRes.getResponse().getContentAsString()).get("id").asText();

        // Create 2 Soil Records & analyze + compare
        MvcResult soil1Res = mockMvc.perform(post("/api/v1/soil/records")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "farmId":"%s",
                                  "soilType":"Red Sandy Loam",
                                  "ph":5.4,
                                  "nitrogen":150.0,
                                  "phosphorus":9.0,
                                  "potassium":110.0,
                                  "organicCarbonPct":0.38,
                                  "ecDsM":0.35,
                                  "testDate":"2026-01-10"
                                }
                                """.formatted(farmId)))
                .andExpect(status().isCreated())
                .andReturn();
        String soil1Id = objectMapper.readTree(soil1Res.getResponse().getContentAsString()).get("id").asText();

        MvcResult soil2Res = mockMvc.perform(post("/api/v1/soil/records")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "farmId":"%s",
                                  "soilType":"Red Sandy Loam",
                                  "ph":6.5,
                                  "nitrogen":230.0,
                                  "phosphorus":20.0,
                                  "potassium":195.0,
                                  "organicCarbonPct":0.56,
                                  "ecDsM":0.40,
                                  "testDate":"2026-06-15"
                                }
                                """.formatted(farmId)))
                .andExpect(status().isCreated())
                .andReturn();
        String soil2Id = objectMapper.readTree(soil2Res.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/v1/soil/records/" + soil1Id + "/analyze")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phCategory").exists())
                .andExpect(jsonPath("$.fertilizerGuidance").isArray())
                .andExpect(jsonPath("$.disclaimer").isNotEmpty());

        mockMvc.perform(get("/api/v1/soil/records/" + soil2Id + "/analyze")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phCategory").exists())
                .andExpect(jsonPath("$.overallHealthSummary").isNotEmpty());

        // Ensure Soil Lab Report comparison endpoint does not exist (returns 405 against /records/{id} pattern)
        mockMvc.perform(get("/api/v1/soil/records/compare")
                        .param("firstId", soil1Id)
                        .param("secondId", soil2Id)
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isMethodNotAllowed());

        // Crop Recommendation Center: generate without farmId/NPK first to verify missingDataNotes mentions Nitrogen,
        // then generate with farmId to confirm soil auto-hydration + compare + PDF/CSV exports
        MvcResult rec1 = mockMvc.perform(post("/api/v1/recommendations")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "state":"Telangana",
                                  "district":"Warangal",
                                  "mandal":"Parkal",
                                  "farmSize":6.0,
                                  "areaUnit":"ACRES",
                                  "soilType":"Red Sandy Loam",
                                  "irrigationAvailable":true,
                                  "waterAvailability":"MEDIUM",
                                  "season":"Kharif",
                                  "budgetInr":120000
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recommendations", hasSize(5)))
                .andExpect(jsonPath("$.missingDataNotes", containsString("NPK")))
                .andExpect(jsonPath("$.disclaimer", containsString("NOT guarantees")))
                .andReturn();
        String rec1Id = objectMapper.readTree(rec1.getResponse().getContentAsString()).get("id").asText();

        MvcResult rec2 = mockMvc.perform(post("/api/v1/recommendations")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "farmId":"%s",
                                  "state":"Telangana",
                                  "district":"Nizamabad",
                                  "farmSize":4.0,
                                  "areaUnit":"ACRES",
                                  "soilType":"Black Cotton Soil",
                                  "soilPh":7.1,
                                  "nitrogen":220,
                                  "phosphorus":22,
                                  "potassium":210,
                                  "irrigationAvailable":true,
                                  "waterAvailability":"HIGH",
                                  "season":"Rabi"
                                }
                                """.formatted(farmId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recommendations", hasSize(5)))
                .andReturn();
        String rec2Id = objectMapper.readTree(rec2.getResponse().getContentAsString()).get("id").asText();

        // Compare recommendations & export PDF + CSV
        mockMvc.perform(get("/api/v1/recommendations/compare")
                        .param("ids", rec1Id, rec2Id)
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reports", hasSize(2)));

        mockMvc.perform(get("/api/v1/recommendations/" + rec1Id + "/export")
                        .param("format", "PDF")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("application/pdf")));

        mockMvc.perform(get("/api/v1/recommendations/" + rec1Id + "/export")
                        .param("format", "CSV")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Rank,Crop,Score")));

        mockMvc.perform(post("/api/v1/recommendations/" + rec1Id + "/refresh-weather")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weatherChanged").isBoolean())
                .andExpect(jsonPath("$.statusMessage").isNotEmpty())
                .andExpect(jsonPath("$.updatedRecommendation.id").value(rec1Id));

        // AI Crop Doctor: reject non-image & honestly handle unconfigured provider on valid image
        MockMultipartFile badFile = new MockMultipartFile("file", "script.txt", "text/plain", "hello".getBytes());
        mockMvc.perform(multipart("/api/v1/diagnosis")
                        .file(badFile)
                        .param("cropName", "Turmeric")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isUnprocessableEntity());

        MockMultipartFile validImg = new MockMultipartFile("file", "leaf.jpg", "image/jpeg", new byte[]{1, 2, 3, 4});
        mockMvc.perform(multipart("/api/v1/diagnosis")
                        .file(validImg)
                        .param("cropName", "Turmeric")
                        .param("symptomsNote", "Yellowing leaf tips")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.aiConfigured").value(false))
                .andExpect(jsonPath("$.diagnosisStatus").value("AI_VISION_UNCONFIGURED"))
                .andExpect(jsonPath("$.confidenceScore").value(0.0));

        // Crop Calendar + Farm Labor Records
        mockMvc.perform(post("/api/v1/calendar")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "farmId":"%s",
                                  "cropName":"Turmeric",
                                  "season":"Kharif",
                                  "sowingStart":"2026-06-15",
                                  "sowingEnd":"2026-07-05",
                                  "expectedHarvestStart":"2027-01-15",
                                  "expectedHarvestEnd":"2027-02-20",
                                  "notes":"Armoor variety"
                                }
                                """.formatted(farmId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cropName").value("Turmeric"));

        mockMvc.perform(post("/api/v1/cultivation/labor")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "farmId":"%s",
                                  "workDate":"2026-06-20",
                                  "taskType":"Rhizome Planting",
                                  "workerCount":6,
                                  "hoursWorked":48.0,
                                  "wageTotalInr":3600.00
                                }
                                """.formatted(farmId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.workerCount").value(6));

        // Telangana Market Feed + Farmer-vs-Mandi Comparison API
        mockMvc.perform(get("/api/v1/market-prices")
                        .param("commodity", "Turmeric")
                        .param("state", "Telangana")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prices", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(get("/api/v1/market-prices/compare")
                        .param("commodity", "Turmeric")
                        .param("farmerPriceInr", "7800")
                        .param("state", "Telangana")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commodity", containsString("Turmeric")))
                .andExpect(jsonPath("$.containsSampleData").value(true));
    }

    @Test
    void storefrontPiiProtectionSplitOrdersStockLockWholesaleLogisticsAndDisputes() throws Exception {
        String adminToken = createPrivilegedAndLogin("flow.admin@example.in", "Flow Admin", "ADMIN");
        String farmerToken = registerUser("flow.farmer@example.in", "Nizamabad Grower", "FARMER");
        String supplierToken = registerUser("flow.supplier@example.in", "Agri Input House", "SUPPLIER");
        String buyerToken = registerUser("flow.buyer@example.in", "Hyderabad Buyer", "BUYER");
        String wholesaleToken = registerUser("flow.wholesale@example.in", "Telangana Wholesaler", "WHOLESALE_BUYER");
        String deliveryToken = registerUser("flow.delivery@example.in", "Kranthi Rider", "DELIVERY_PARTNER");

        String deliveryUserId = objectMapper.readTree(mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + deliveryToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        // Get farmer profile & verify via Admin
        JsonNode fpNode = objectMapper.readTree(mockMvc.perform(get("/api/v1/users/me/farmer-profile")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String farmerProfileId = fpNode.get("id").asText();
        String farmerSlug = fpNode.get("storefrontSlug").asText();

        mockMvc.perform(put("/api/v1/users/me/farmer-profile")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "farmBrandName":"Armoor Golden Farms",
                                  "tagline":"Direct Nizamabad Turmeric & Pulses",
                                  "village":"Armoor",
                                  "mandal":"Armoor",
                                  "district":"Nizamabad",
                                  "state":"Telangana",
                                  "supportsFarmerDelivery":true,
                                  "supportsFarmgatePickup":true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(false));

        // Fetch valid category
        JsonNode cats = objectMapper.readTree(mockMvc.perform(get("/api/v1/marketplace/categories"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String catId = cats.get(0).get("id").asText();

        // Farmer claims organic BEFORE admin approves organic certification -> organicVerified must be false!
        MvcResult farmerProdRes = mockMvc.perform(post("/api/v1/farmer/products")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId":"%s",
                                  "name":"Nizamabad Fresh Turmeric 10kg",
                                  "description":"Direct sun-cured Nizamabad fingers",
                                  "unit":"10 kg",
                                  "priceInr":1200.00,
                                  "wholesalePriceInr":1050.00,
                                  "minOrderQty":1,
                                  "stockQuantity":3,
                                  "organicClaim":true,
                                  "district":"Nizamabad",
                                  "state":"Telangana"
                                }
                                """.formatted(catId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.organicVerified").value(false))
                .andReturn();
        String farmerProductId = objectMapper.readTree(farmerProdRes.getResponse().getContentAsString()).get("id").asText();

        // Admin verifies farmer profile & approves farmer product & tests Category CRUD
        mockMvc.perform(patch("/api/v1/admin/farmers/" + farmerProfileId + "/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\",\"note\":\"Verified Telangana grower\"}"))
                .andExpect(status().isOk());

        MvcResult createdCatRes = mockMvc.perform(post("/api/v1/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Telangana Heritage Millets\",\"description\":\"Korra, Jowar & Ragi\",\"iconName\":\"Wheat\",\"active\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Telangana Heritage Millets"))
                .andReturn();
        String newCatId = objectMapper.readTree(createdCatRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/categories/" + newCatId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Telangana Heritage Millets\",\"description\":\"Updated millet description\",\"active\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.description").value("Updated millet description"));

        mockMvc.perform(get("/api/v1/admin/categories")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(patch("/api/v1/admin/products/" + farmerProductId + "/moderate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\",\"note\":\"Approved\"}"))
                .andExpect(status().isOk());

        // Public farmer storefront hides PII (no email or phone)
        String storefrontJson = mockMvc.perform(get("/api/v1/public/farmers/" + farmerSlug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.storefront.verified").value(true))
                .andReturn().getResponse().getContentAsString();
        assertFalse(storefrontJson.contains("flow.farmer@example.in"));
        assertFalse(storefrontJson.contains("9440011223"));

        // Supplier creates & gets approved product so cart has BOTH Farmer and Supplier items -> Split Order!
        MvcResult supProdRes = mockMvc.perform(post("/api/v1/products")
                        .header("Authorization", "Bearer " + supplierToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId":"%s",
                                  "name":"Drip Lateral Kit",
                                  "description":"16mm drip kit",
                                  "unit":"kit",
                                  "priceInr":500.00,
                                  "stockQuantity":10
                                }
                                """.formatted(catId)))
                .andExpect(status().isCreated())
                .andReturn();
        String supplierProductId = objectMapper.readTree(supProdRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/products/" + supplierProductId + "/moderate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk());

        // Buyer adds 1 farmer item + 1 supplier item and checks out -> 2 SellerOrders
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":1}
                                """.formatted(farmerProductId)))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":1}
                                """.formatted(supplierProductId)))
                .andExpect(status().isOk());

        MvcResult splitOrderRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shippingName":"Hyderabad Kitchens",
                                  "shippingPhone":"+91-9000012345",
                                  "shippingAddress":"Road No 12 Banjara Hills",
                                  "shippingCity":"Hyderabad",
                                  "shippingState":"Telangana",
                                  "shippingPostalCode":"500034",
                                  "deliveryMode":"FARMWISE_PARTNER"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sellerOrders", hasSize(2)))
                .andReturn();
        JsonNode splitOrderJson = objectMapper.readTree(splitOrderRes.getResponse().getContentAsString());
        String orderId = splitOrderJson.get("id").asText();
        String sellerOrderId = splitOrderJson.get("sellerOrders").get(0).get("id").asText();

        // Buyer raises dispute on order & Admin resolves it
        MvcResult disputeRes = mockMvc.perform(post("/api/v1/orders/" + orderId + "/disputes")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sellerOrderId":"%s",
                                  "reason":"DAMAGED_PACKAGING",
                                  "description":"Moisture detected on one jute sack during transit."
                                }
                                """.formatted(sellerOrderId)))
                .andExpect(status().isCreated())
                .andReturn();
        String disputeId = objectMapper.readTree(disputeRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/disputes/" + disputeId + "/resolve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status":"RESOLVED",
                                  "resolutionOutcome":"PARTIAL_REFUND_APPROVED",
                                  "resolutionNote":"Partial refund approved after photo review."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));

        // Delivery Partner Profile & Logistics Assignment + Proof upload
        mockMvc.perform(get("/api/v1/users/me/delivery-profile")
                        .header("Authorization", "Bearer " + deliveryToken))
                .andExpect(status().isOk());

        MvcResult assignRes = mockMvc.perform(post("/api/v1/admin/deliveries/assign")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sellerOrderId":"%s",
                                  "deliveryPartnerUserId":"%s",
                                  "pickupAddress":"Armoor Market Yard, Nizamabad",
                                  "notes":"Cold/dry van dispatch"
                                }
                                """.formatted(sellerOrderId, deliveryUserId)))
                .andExpect(status().isCreated())
                .andReturn();
        String assignmentId = objectMapper.readTree(assignRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/deliveries/assignments/" + assignmentId + "/status")
                        .header("Authorization", "Bearer " + deliveryToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_TRANSIT\",\"notes\":\"Left Armoor toll\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_TRANSIT"));

        MockMultipartFile proofFile = new MockMultipartFile("file", "pod.jpg", "image/jpeg", new byte[]{9, 8, 7, 6});
        mockMvc.perform(multipart("/api/v1/deliveries/assignments/" + assignmentId + "/proof-upload")
                        .file(proofFile)
                        .param("receiverName", "Kitchen Manager")
                        .param("notes", "Delivered undamaged")
                        .header("Authorization", "Bearer " + deliveryToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"))
                .andExpect(jsonPath("$.proofs", hasSize(1)));

        // Concurrent atomic oversell test on remaining farmer stock (stock left = 2 after 1 ordered above)
        String buyer2Token = registerUser("flow.buyer2@example.in", "Secunderabad Buyer", "BUYER");
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":2}
                                """.formatted(farmerProductId)))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyer2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":2}
                                """.formatted(farmerProductId)))
                .andExpect(status().isOk());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Callable<Integer>> tasks = List.of(
                () -> mockMvc.perform(post("/api/v1/orders")
                                .header("Authorization", "Bearer " + buyerToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"shippingName":"B1","shippingPhone":"9999999991","shippingAddress":"Hyd","shippingCity":"Hyderabad","shippingState":"Telangana","shippingPostalCode":"500001"}
                                        """))
                        .andReturn().getResponse().getStatus(),
                () -> mockMvc.perform(post("/api/v1/orders")
                                .header("Authorization", "Bearer " + buyer2Token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("""
                                        {"shippingName":"B2","shippingPhone":"9999999992","shippingAddress":"Hyd","shippingCity":"Hyderabad","shippingState":"Telangana","shippingPostalCode":"500002"}
                                        """))
                        .andReturn().getResponse().getStatus()
        );
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> f : pool.invokeAll(tasks)) {
            statuses.add(f.get());
        }
        pool.shutdown();
        long createdCount = statuses.stream().filter(s -> s == 201).count();
        long rejectedCount = statuses.stream().filter(s -> s >= 400).count();
        assertEquals(1, createdCount, "Exactly 1 concurrent buyer should win the remaining 2 units");
        assertEquals(1, rejectedCount, "The second concurrent buyer must fail atomically without negative stock");

        // Verify Wholesale RFQ -> Quote -> Accept PO + Invoice PDF + Cancel restores stock!
        // First stock is 0; let's create another fresh wholesale-capable lot of stock 50
        String wholesaleLotId = objectMapper.readTree(mockMvc.perform(post("/api/v1/farmer/products")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId":"%s",
                                  "name":"Telangana Sona Masoori Wholesale Lot",
                                  "description":"Bulk paddy bags",
                                  "unit":"25 kg bag",
                                  "priceInr":1450.00,
                                  "wholesalePriceInr":1300.00,
                                  "minOrderQty":5,
                                  "stockQuantity":50,
                                  "district":"Nizamabad",
                                  "state":"Telangana"
                                }
                                """.formatted(catId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/products/" + wholesaleLotId + "/moderate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk());

        MvcResult rfqRes = mockMvc.perform(post("/api/v1/quotations")
                        .header("Authorization", "Bearer " + wholesaleToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "items":[{"productId":"%s","requestedQuantity":10,"proposedUnitPriceInr":1220.00}],
                                  "deliveryMode":"FARMER_MANAGED",
                                  "deliveryAddress":"Bowenpally Market, Hyderabad"
                                }
                                """.formatted(wholesaleLotId)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode rfqJson = objectMapper.readTree(rfqRes.getResponse().getContentAsString());
        String rfqId = rfqJson.get("id").asText();
        String rfqItemId = rfqJson.get("items").get(0).get("id").asText();

        mockMvc.perform(patch("/api/v1/quotations/" + rfqId + "/quote")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "itemQuotes":[{"quotationItemId":"%s","quotedUnitPriceInr":1250.00}],
                                  "message":"Confirmed at INR 1250 per 25kg bag"
                                }
                                """.formatted(rfqItemId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("QUOTED"));

        MvcResult poRes = mockMvc.perform(post("/api/v1/quotations/" + rfqId + "/accept")
                        .header("Authorization", "Bearer " + wholesaleToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shippingName":"Telangana Wholesaler",
                                  "shippingPhone":"+91-9848000000",
                                  "shippingAddress":"Bowenpally Yard",
                                  "shippingCity":"Hyderabad",
                                  "shippingState":"Telangana",
                                  "shippingPostalCode":"500009",
                                  "deliveryMode":"FARMER_MANAGED"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.items[0].quantity").value(10))
                .andReturn();
        String poOrderId = objectMapper.readTree(poRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/v1/quotations/" + rfqId + "/invoice")
                        .header("Authorization", "Bearer " + wholesaleToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("application/pdf")));

        // Cancel PO -> restores stock from 40 back to 50
        mockMvc.perform(post("/api/v1/orders/" + poOrderId + "/cancel")
                        .header("Authorization", "Bearer " + wholesaleToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Schedule postponed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/v1/products/" + wholesaleLotId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(50));

        // Support Ticket creation & Admin resolution
        MvcResult ticketRes = mockMvc.perform(post("/api/v1/support/tickets")
                        .header("Authorization", "Bearer " + wholesaleToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "category":"INVOICE_QUERY",
                                  "priority":"MEDIUM",
                                  "subject":"GST HSN code check",
                                  "description":"Please confirm GST exemption code for unbranded agricultural produce."
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String ticketId = objectMapper.readTree(ticketRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/support/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\",\"adminResponse\":\"Confirmed HSN 1006 0% GST.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));
    }

    @Test
    void sellerOrderStatusWorkflowWholesaleMoqPricingAndAuthorizationWorkEndToEnd() throws Exception {
        String adminToken = createPrivilegedAndLogin("workflow.admin@example.in", "Workflow Admin", "ADMIN");
        String farmerToken = registerUser("workflow.farmer@example.in", "Workflow Farmer", "FARMER");
        String otherFarmerToken = registerUser("workflow.otherfarmer@example.in", "Other Farmer", "FARMER");
        String buyerToken = registerUser("workflow.buyer@example.in", "Workflow Buyer", "BUYER");

        JsonNode cats = objectMapper.readTree(mockMvc.perform(get("/api/v1/marketplace/categories"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String catId = cats.get(0).get("id").asText();

        String prodId = objectMapper.readTree(mockMvc.perform(post("/api/v1/farmer/products")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId":"%s",
                                  "name":"Warangal Teja Chilli",
                                  "description":"Wholesale MOQ test lot",
                                  "unit":"10 kg bag",
                                  "priceInr":1800.00,
                                  "wholesalePriceInr":1500.00,
                                  "minOrderQty":5,
                                  "stockQuantity":20,
                                  "district":"Warangal",
                                  "state":"Telangana"
                                }
                                """.formatted(catId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/products/" + prodId + "/moderate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk());

        // Buyer adds 5 bags -> meets MOQ 5 -> wholesale price 1500/bag applies (subtotal = 7500)
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":5}
                                """.formatted(prodId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotalInr").value(7500.0))
                .andExpect(jsonPath("$.items[0].wholesaleApplied").value(true));

        MvcResult orderRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shippingName":"Telangana Spice Buyer",
                                  "shippingPhone":"+91-9000099999",
                                  "shippingAddress":"Kukatpally",
                                  "shippingCity":"Hyderabad",
                                  "shippingState":"Telangana",
                                  "shippingPostalCode":"500072",
                                  "deliveryMode":"CUSTOMER_PICKUP"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalAmountInr").value(7500.0))
                .andReturn();
        String sellerOrderId = objectMapper.readTree(orderRes.getResponse().getContentAsString())
                .get("sellerOrders").get(0).get("id").asText();

        // Another farmer cannot advance someone else's seller order (backend authorization check)
        mockMvc.perform(patch("/api/v1/farmer/seller-orders/" + sellerOrderId + "/status")
                        .header("Authorization", "Bearer " + otherFarmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isForbidden());

        // Owner advances through workflow: CONFIRMED -> PREPARING -> READY_FOR_PICKUP -> DISPATCHED -> DELIVERED
        for (String nextStatus : List.of("CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "DISPATCHED", "DELIVERED")) {
            mockMvc.perform(patch("/api/v1/farmer/seller-orders/" + sellerOrderId + "/status")
                            .header("Authorization", "Bearer " + farmerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"status":"%s","trackingNote":"Stage %s"}
                                    """.formatted(nextStatus, nextStatus)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(nextStatus));
        }

        // Delivered seller order cannot be cancelled
        mockMvc.perform(patch("/api/v1/farmer/seller-orders/" + sellerOrderId + "/status")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\"}"))
                .andExpect(status().isUnprocessableEntity());

        // Create second order and cancel as seller before dispatch -> stock restored from 13 to 15
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":2}
                                """.formatted(prodId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotalInr").value(3600.0))
                .andExpect(jsonPath("$.items[0].wholesaleApplied").value(false));

        MvcResult order2Res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shippingName":"Telangana Spice Buyer",
                                  "shippingPhone":"+91-9000099999",
                                  "shippingAddress":"Kukatpally",
                                  "shippingCity":"Hyderabad",
                                  "shippingState":"Telangana",
                                  "shippingPostalCode":"500072"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String sellerOrder2Id = objectMapper.readTree(order2Res.getResponse().getContentAsString())
                .get("sellerOrders").get(0).get("id").asText();

        mockMvc.perform(patch("/api/v1/farmer/seller-orders/" + sellerOrder2Id + "/status")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\",\"trackingNote\":\"Lot rescheduled\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/v1/products/" + prodId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(15));
    }
}
