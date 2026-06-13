package com.banking.controller;

import com.banking.service.StockService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

/**
 * REST endpoints for market data: a snapshot of tracked tickers and
 * a single-symbol price lookup, backed by StockService's cached feed.
 */
@RestController
@RequestMapping("/api/stocks")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping("/snapshot")
    public ResponseEntity<List<Map<String, Object>>> getMarketSnapshot() {
        return ResponseEntity.ok(stockService.getTopStocks());
    }

    @GetMapping("/price/{symbol}")
    public ResponseEntity<Map<String, Object>> getStockPrice(@PathVariable String symbol) {
        try {
            Double price = stockService.getPrice(symbol);
            return ResponseEntity.ok(Map.of("symbol", symbol.toUpperCase(), "price", price));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
