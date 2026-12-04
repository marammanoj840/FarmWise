package com.farmwise.backend.marketprice;

import com.farmwise.backend.config.IntegrationConfig.IntegrationProperties;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MarketPriceService {

    private final MarketPriceRepository priceRepository;
    private final IntegrationProperties properties;

    public MarketPriceService(MarketPriceRepository priceRepository, IntegrationProperties properties) {
        this.priceRepository = priceRepository;
        this.properties = properties;
    }

    public record MarketPriceItem(
            UUID id,
            String commodity,
            String variety,
            String marketName,
            String district,
            String state,
            BigDecimal minPriceInr,
            BigDecimal maxPriceInr,
            BigDecimal modalPriceInr,
            String unit,
            LocalDate priceDate,
            String dataSource,
            boolean sampleData,
            OffsetDateTime fetchedAt) {
    }

    public record MarketPriceFeedResponse(
            boolean liveFeedConfigured,
            String providerName,
            boolean containsSampleData,
            String notice,
            List<String> commodities,
            List<String> markets,
            List<MarketPriceItem> prices) {
    }

    @Transactional(readOnly = true)
    public MarketPriceFeedResponse searchPrices(String commodity, String state, String market) {
        List<MarketPriceEntity> all = priceRepository.findAllByOrderByPriceDateDescCommodityAsc();

        List<String> commodities = all.stream().map(MarketPriceEntity::getCommodity).distinct().sorted().toList();
        List<String> markets = all.stream().map(MarketPriceEntity::getMarketName).distinct().sorted().toList();

        List<MarketPriceItem> filtered = all.stream()
                .filter(p -> commodity == null || commodity.isBlank()
                        || p.getCommodity().toLowerCase().contains(commodity.trim().toLowerCase()))
                .filter(p -> state == null || state.isBlank()
                        || p.getState().toLowerCase().contains(state.trim().toLowerCase()))
                .filter(p -> market == null || market.isBlank()
                        || p.getMarketName().toLowerCase().contains(market.trim().toLowerCase()))
                .map(this::toItem)
                .toList();

        boolean liveConfigured = properties.getMarket().isLiveConfigured();
        boolean hasSample = filtered.stream().anyMatch(MarketPriceItem::sampleData);
        String notice = liveConfigured
                ? "Connected to configured market feed adapter: " + properties.getMarket().getProvider()
                : "External Agmarknet / eNAM API credentials are not configured. "
                        + "Displaying reference baseline mandi prices marked SAMPLE until live market feed credentials are configured.";

        return new MarketPriceFeedResponse(
                liveConfigured,
                properties.getMarket().getProvider(),
                hasSample || !liveConfigured,
                notice,
                commodities,
                markets,
                filtered);
    }

    public record MandiComparisonResponse(
            String commodity,
            BigDecimal farmerOfferedPriceInr,
            String comparisonUnit,
            BigDecimal referenceMandiModalInr,
            String referenceMarketName,
            LocalDate referencePriceDate,
            BigDecimal differenceInr,
            double differencePct,
            boolean containsSampleData,
            String summaryNote) {
    }

    @Transactional(readOnly = true)
    public MandiComparisonResponse compareFarmerVsMandi(
            String commodity, BigDecimal farmerPriceInr, String state) {
        List<MarketPriceEntity> matches = priceRepository.findAllByOrderByPriceDateDescCommodityAsc().stream()
                .filter(p -> commodity != null && p.getCommodity().toLowerCase().contains(commodity.trim().toLowerCase()))
                .filter(p -> state == null || state.isBlank() || p.getState().toLowerCase().contains(state.trim().toLowerCase()))
                .toList();
        if (matches.isEmpty()) {
            return new MandiComparisonResponse(
                    commodity, farmerPriceInr, "QUINTAL", null, "No matching reference market",
                    null, null, 0.0, true,
                    "No matching mandi benchmark found for '" + commodity + "'.");
        }
        MarketPriceEntity best = matches.get(0);
        BigDecimal modal = best.getModalPriceInr();
        BigDecimal diff = farmerPriceInr.subtract(modal);
        double diffPct = modal.doubleValue() > 0 ? Math.round((diff.doubleValue() / modal.doubleValue()) * 10000.0) / 100.0 : 0.0;
        String summary = diff.compareTo(BigDecimal.ZERO) >= 0
                ? "Farmer price is INR " + diff + " (" + diffPct + "%) above reference modal price at " + best.getMarketName()
                : "Farmer direct price saves buyer INR " + diff.abs() + " (" + Math.abs(diffPct) + "%) vs reference modal price at " + best.getMarketName();
        return new MandiComparisonResponse(
                best.getCommodity(), farmerPriceInr, best.getUnit(), modal, best.getMarketName(),
                best.getPriceDate(), diff, diffPct, best.isSampleData(), summary);
    }

    private MarketPriceItem toItem(MarketPriceEntity e) {
        return new MarketPriceItem(
                e.getId(),
                e.getCommodity(),
                e.getVariety(),
                e.getMarketName(),
                e.getDistrict(),
                e.getState(),
                e.getMinPriceInr(),
                e.getMaxPriceInr(),
                e.getModalPriceInr(),
                e.getUnit(),
                e.getPriceDate(),
                e.getDataSource(),
                e.isSampleData(),
                e.getFetchedAt());
    }
}
