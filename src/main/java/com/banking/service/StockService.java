package com.banking.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import java.util.List;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;

@Service
public class StockService {

    @Value("${polygon.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    public String getStockPrice(String ticker) {
        try {
            String processedTicker = ticker.toUpperCase().trim();
            // Basic Crypto Mapping
            if (List.of("BTC", "ETH", "SOL", "XRP", "ADA", "DOGE").contains(processedTicker)) {
                processedTicker = "X:" + processedTicker + "USD";
            }

            System.out.println("TOOL CALLED: Fetching price for " + ticker + " (Mapped to: " + processedTicker + ")");

            String url = "https://api.polygon.io/v2/aggs/ticker/" + processedTicker + "/prev?adjusted=true&apiKey="
                    + apiKey;
            System.out.println("DEBUG API URL: " + url); // Log full URL for debugging

            ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);

            if (response.getBody() != null && response.getBody().containsKey("results")) {
                List<Map<String, Object>> results = (List<Map<String, Object>>) response.getBody().get("results");
                if (!results.isEmpty()) {
                    Map<String, Object> data = results.get(0);
                    double close = Double.parseDouble(String.valueOf(data.get("c")));
                    return "The price of " + processedTicker + " is $" + close;
                }
            }
        } catch (Exception e) {
            System.err.println("Error fetching price for " + ticker + ": " + e.getMessage());
            return "Error fetching price for " + ticker;
        }
        return "Price not found for " + ticker;
    }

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

    public List<Map<String, Object>> getTopStocks() {
        List<Map<String, Object>> stockDataList = new ArrayList<>();
        // List of major tech stocks to rotate through
        List<String> tickers = new ArrayList<>(
                List.of("AAPL", "NVDA", "MSFT", "GOOGL", "AMZN", "TSLA", "META", "AMD", "NFLX"));

        // Shuffle to get random 3 each time
        Collections.shuffle(tickers);
        List<String> selectedTickers = tickers.subList(0, 3);

        for (String ticker : selectedTickers) {
            try {
                // Polygon.io Previous Close Endpoint
                String url = "https://api.polygon.io/v2/aggs/ticker/" + ticker + "/prev?adjusted=true&apiKey=" + apiKey;
                ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);

                if (response.getBody() != null && response.getBody().containsKey("results")) {
                    List<Map<String, Object>> results = (List<Map<String, Object>>) response.getBody().get("results");
                    if (!results.isEmpty()) {
                        Map<String, Object> data = results.get(0);

                        double close = Double.parseDouble(String.valueOf(data.get("c")));
                        double open = Double.parseDouble(String.valueOf(data.get("o")));
                        double changePercent = ((close - open) / open) * 100;

                        Map<String, Object> stockInfo = new HashMap<>();
                        stockInfo.put("name", ticker);
                        stockInfo.put("value", String.format("$%.2f", close));
                        stockInfo.put("change", String.format("%+.2f%%", changePercent));
                        stockInfo.put("trend", changePercent >= 0 ? "up" : "down");

                        stockDataList.add(stockInfo);
                    }
                }
            } catch (Exception e) {
                System.err.println("Failed to fetch snapshot for " + ticker + ": " + e.getMessage());
            }
        }

        // Fallback if API fails completely (prevent empty UI)
        if (stockDataList.isEmpty()) {
            Map<String, Object> fallback = new HashMap<>();
            fallback.put("name", "Market Data Unavailable");
            fallback.put("value", "---");
            fallback.put("change", "0.0%");
            fallback.put("trend", "up");
            stockDataList.add(fallback);
        }

        return stockDataList;
    }
}
