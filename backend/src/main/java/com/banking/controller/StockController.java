package com.banking.controller;

import com.banking.service.StockService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stocks")
@CrossOrigin(origins = { "http://localhost:5173", "http://127.0.0.1:5173" }, allowedHeaders = "*")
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
