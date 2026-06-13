package com.banking.controller;

import com.banking.model.Portfolio;
import com.banking.model.User;
import com.banking.service.PortfolioService;
import com.banking.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

/**
 * REST endpoints for the user's investment portfolio: a holdings/value
 * summary plus buy and sell orders. Buys are dollar-amount based while
 * sells are share-quantity based (see the inner TradeRequest payload).
 */
@RestController
@RequestMapping("/api/portfolio")
@SuppressWarnings("null")
public class PortfolioController {

    private final PortfolioService portfolioService;
    private final UserRepository userRepository;

    public PortfolioController(PortfolioService portfolioService, UserRepository userRepository) {
        this.portfolioService = portfolioService;
        this.userRepository = userRepository;
    }

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary() {
        User user = getAuthenticatedUser();
        return ResponseEntity.ok(portfolioService.getPortfolioSummary(user.getId()));
    }

    @PostMapping("/buy")
    public ResponseEntity<?> buyAsset(@RequestBody TradeRequest request) {
        try {
            User user = getAuthenticatedUser();
            Portfolio.AssetType type = Portfolio.AssetType.valueOf(request.getAssetType().toUpperCase());
            // Use request.getAmount() for dollar-based buy
            Portfolio item = portfolioService.buyAsset(user.getId(), request.getSymbol(), request.getAmount(), type);
            return ResponseEntity.ok(item);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/sell")
    public ResponseEntity<?> sellAsset(@RequestBody TradeRequest request) {
        try {
            User user = getAuthenticatedUser();
            // Use request.getQuantity() for share-based sell
            portfolioService.sellAsset(user.getId(), request.getSymbol(), request.getQuantity());
            return ResponseEntity.ok(Map.of("message", "Sold successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    public static class TradeRequest {
        private String symbol;
        private BigDecimal quantity;
        private BigDecimal amount; // New field for Dollar-based buy
        private BigDecimal price; // Optional/Ignored now as backend fetches it
        private String assetType; // STOCK or CRYPTO

        // Getters and Setters
        public String getSymbol() {
            return symbol;
        }

        public void setSymbol(String symbol) {
            this.symbol = symbol;
        }

        public BigDecimal getQuantity() {
            return quantity;
        }

        public void setQuantity(BigDecimal quantity) {
            this.quantity = quantity;
        }

        public BigDecimal getAmount() {
            return amount;
        }

        public void setAmount(BigDecimal amount) {
            this.amount = amount;
        }

        public BigDecimal getPrice() {
            return price;
        }

        public void setPrice(BigDecimal price) {
            this.price = price;
        }

        public String getAssetType() {
            return assetType;
        }

        public void setAssetType(String assetType) {
            this.assetType = assetType;
        }
    }
}
