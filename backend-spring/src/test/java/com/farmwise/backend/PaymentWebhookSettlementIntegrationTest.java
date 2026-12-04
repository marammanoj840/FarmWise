package com.farmwise.backend;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.farmwise.backend.entity.RoleEntity;
import com.farmwise.backend.marketplace.ConfigurablePaymentProvider;
import com.farmwise.backend.repository.RoleRepository;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.integrations.payment.provider=razorpay",
        "app.integrations.payment.key-id=rzp_test_farmwise",
        "app.integrations.payment.key-secret=rzp_test_secret_987654",
        "app.integrations.payment.webhook-secret=rzp_webhook_secret_123456"
})
class PaymentWebhookSettlementIntegrationTest {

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

    private int ipSeq = 10;

    private String nextIp() {
        return "10.89.1." + (++ipSeq);
    }

    private String registerUser(String email, String role) throws Exception {
        String body = """
                {
                  "fullName": "Pay User",
                  "email": "%s",
                  "password": "StrongPassword#2026",
                  "role": "%s"
                }
                """.formatted(email, role);
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", nextIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private String createAdminAndLogin() throws Exception {
        String email = "pay.admin@example.in";
        if (userRepository.findByEmailIgnoreCase(email).isEmpty()) {
            RoleEntity role = roleRepository.findByName("ADMIN").orElseThrow();
            UserEntity u = new UserEntity();
            u.setEmail(email);
            u.setFullName("Pay Admin");
            u.setPasswordHash(passwordEncoder.encode("PrivilegedPass#2026"));
            u.setPrimaryRole("ADMIN");
            u.setActive(true);
            u.setEmailVerified(true);
            u.getRoles().add(role);
            userRepository.save(u);
        }
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", nextIp())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"pay.admin@example.in\",\"password\":\"PrivilegedPass#2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void signedPaymentVerifyWebhookIdempotencyEarningsPayoutAndRefund() throws Exception {
        String adminToken = createAdminAndLogin();
        String farmerToken = registerUser("pay.farmer@example.in", "FARMER");
        String buyerToken = registerUser("pay.buyer@example.in", "BUYER");

        String farmerUserId = objectMapper.readTree(mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        String catId = objectMapper.readTree(mockMvc.perform(get("/api/v1/marketplace/categories"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asText();

        String productId = objectMapper.readTree(mockMvc.perform(post("/api/v1/farmer/products")
                        .header("Authorization", "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId":"%s",
                                  "name":"Telangana Chana Dal 10kg",
                                  "description":"Direct farm pulse lot",
                                  "unit":"10 kg",
                                  "priceInr":1000.00,
                                  "stockQuantity":20
                                }
                                """.formatted(catId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/v1/admin/products/" + productId + "/moderate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":2}
                                """.formatted(productId)))
                .andExpect(status().isOk());

        // Checkout Order 1 (Verify via /payments/verify)
        MvcResult order1Res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shippingName":"Buyer One",
                                  "shippingPhone":"9848011122",
                                  "shippingAddress":"Kukatpally",
                                  "shippingCity":"Hyderabad",
                                  "shippingState":"Telangana",
                                  "shippingPostalCode":"500072"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("PENDING_GATEWAY_CAPTURE"))
                .andReturn();
        JsonNode o1Json = objectMapper.readTree(order1Res.getResponse().getContentAsString());
        String order1Id = o1Json.get("id").asText();
        String order1Num = o1Json.get("orderNumber").asText();
        String providerOrderRef = "order_fw_" + order1Num.replaceAll("[^A-Za-z0-9]", "");
        String paymentId = "pay_fw_test_001";

        // Forged HMAC signature must be rejected
        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "orderId":"%s",
                                  "providerOrderId":"%s",
                                  "providerPaymentId":"%s",
                                  "signature":"deadbeef_invalid_sig"
                                }
                                """.formatted(order1Id, providerOrderRef, paymentId)))
                .andExpect(status().isUnprocessableEntity());

        // Valid HMAC signature succeeds and creates farmer_earnings
        String validSig = ConfigurablePaymentProvider.hmacSha256Hex(
                providerOrderRef + "|" + paymentId, "rzp_test_secret_987654");

        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "orderId":"%s",
                                  "providerOrderId":"%s",
                                  "providerPaymentId":"%s",
                                  "signature":"%s"
                                }
                                """.formatted(order1Id, providerOrderRef, paymentId, validSig)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        // Checkout Order 2 -> settle via Signed Webhook + verify Idempotency
        mockMvc.perform(post("/api/v1/marketplace/cart/items")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productId":"%s","quantity":1}
                                """.formatted(productId)))
                .andExpect(status().isOk());

        MvcResult order2Res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shippingName":"Buyer Two",
                                  "shippingPhone":"9848011123",
                                  "shippingAddress":"Madhapur",
                                  "shippingCity":"Hyderabad",
                                  "shippingState":"Telangana",
                                  "shippingPostalCode":"500081"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String order2Num = objectMapper.readTree(order2Res.getResponse().getContentAsString()).get("orderNumber").asText();
        String providerOrder2Ref = "order_fw_" + order2Num.replaceAll("[^A-Za-z0-9]", "");
        String rawWebhook = """
                {"eventId":"evt_fw_002","providerOrderId":"%s","providerPaymentId":"pay_fw_002","status":"CAPTURED"}
                """.formatted(providerOrder2Ref).trim();

        // Reject invalid webhook signature
        mockMvc.perform(post("/api/v1/payments/webhook")
                        .header("X-Razorpay-Signature", "invalid_hmac")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rawWebhook))
                .andExpect(status().isUnauthorized());

        String webhookSig = ConfigurablePaymentProvider.hmacSha256Hex(rawWebhook, "rzp_webhook_secret_123456");
        mockMvc.perform(post("/api/v1/payments/webhook")
                        .header("X-Razorpay-Signature", webhookSig)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rawWebhook))
                .andExpect(status().isOk());

        // Duplicate webhook event returns idempotent success without duplicating earnings
        mockMvc.perform(post("/api/v1/payments/webhook")
                        .header("X-Razorpay-Signature", webhookSig)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rawWebhook))
                .andExpect(status().isOk());

        // Farmer views earnings (2 earnings: INR 2000 + INR 1000 = 3000 gross, 5% commission = 150, net = 2850)
        mockMvc.perform(get("/api/v1/farmer/earnings")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.earnings", hasSize(2)))
                .andExpect(jsonPath("$.totalGrossInr").value(3000.0))
                .andExpect(jsonPath("$.pendingSettlementInr").value(2850.0));

        // Admin settles farmer payout -> settledInr becomes 2850
        mockMvc.perform(post("/api/v1/admin/payouts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sellerUserId":"%s","payoutMethod":"NEFT_IMPS","notes":"Weekly Telangana settlement"}
                                """.formatted(farmerUserId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountInr").value(2850.0));

        mockMvc.perform(get("/api/v1/farmer/payouts")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        // Admin lists payment transactions & sees verified captured payments
        mockMvc.perform(get("/api/v1/admin/payments")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(2))))
                .andExpect(jsonPath("$[*].orderNumber", hasItem(order2Num)));

        // Issue a refund on Order 1
        mockMvc.perform(post("/api/v1/admin/refunds")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"orderId":"%s","amountInr":200.00,"reason":"Transit weight variance adjustment"}
                                """.formatted(order1Id)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PROCESSED"));
    }
}
