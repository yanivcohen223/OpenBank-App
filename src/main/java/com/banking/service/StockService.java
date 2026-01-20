package com.banking.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import java.util.List;

@Service
public class StockService {

    @Value("${polygon.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    public String getTopMarketTrends() {
        // Fetching specific major indices/ETFs: SPY (S&P 500), QQQ (Nasdaq-100)
        String[] tickers = { "SPY", "QQQ" };
        StringBuilder marketSummary = new StringBuilder();

        for (String ticker : tickers) {
            try {
                // Polygon.io Previous Close Endpoint (Free tier friendly substitute for
                // real-time)
                String url = "https://api.polygon.io/v2/aggs/ticker/" + ticker + "/prev?adjusted=true&apiKey=" + apiKey;
                ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);

                if (response.getBody() != null && response.getBody().containsKey("results")) {
                    List<Map<String, Object>> results = (List<Map<String, Object>>) response.getBody().get("results");
                    if (!results.isEmpty()) {
                        Map<String, Object> data = results.get(0);
                        // 'c' = Close Price, 'o' = Open Price
                        // Determine daily change relative to Open (simulated day change) or use
                        // previous
                        // Close if checking vs day before
                        double close = Double.parseDouble(String.valueOf(data.get("c")));
                        double open = Double.parseDouble(String.valueOf(data.get("o")));

                        double change = ((close - open) / open) * 100;
                        String trend = change >= 0 ? "+" : ""; // Negative numbers typically have '-' automatically
                        String name = ticker.equals("SPY") ? "S&P 500" : (ticker.equals("QQQ") ? "Nasdaq" : ticker);

                        marketSummary.append(name)
                                .append(": $").append(close)
                                .append(" (").append(trend).append(String.format("%.2f", change)).append("%)")
                                .append(", ");
                    }
                }
            } catch (Exception e) {
                System.err.println("Failed to fetch data for " + ticker + ": " + e.getMessage());
            }
        }

        if (marketSummary.length() == 0) {
            return "Market data currently unavailable (Check API Key or Network).";
        }

        // Remove trailing comma
        if (marketSummary.length() > 2) {
            marketSummary.setLength(marketSummary.length() - 2);
        }

        return marketSummary.toString();
    }
}
