package com.banking.service;

import com.banking.model.User;
import com.banking.repository.UserRepository;
import dev.langchain4j.agent.tool.Tool;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class InvestmentTools {

    private final PortfolioService portfolioService;
    private final StockService stockService;
    private final UserRepository userRepository;

    public InvestmentTools(PortfolioService portfolioService, StockService stockService,
            UserRepository userRepository) {
        this.portfolioService = portfolioService;
        this.stockService = stockService;
        this.userRepository = userRepository;
    }

    @Tool("Get the current user's portfolio summary, including assets, total value, and cash balance.")
    public String getPortfolioSummary() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated()) {
                return "User is not authenticated.";
            }
            String email = auth.getName();
            User user = userRepository.findByEmail(email).orElse(null);
            if (user == null) {
                return "User not found.";
            }

            Map<String, Object> summary = portfolioService.getPortfolioSummary(user.getId());
            return summary.toString(); // Map.toString() gives {key=value, ...} which is readable enough for LLM
        } catch (Exception e) {
            return "Error fetching portfolio: " + e.getMessage();
        }
    }

    @Tool("Get the current stock price for a given ticker symbol (e.g., AAPL, BTC, ETH).")
    public String getStockPrice(String ticker) {
        return stockService.getStockPrice(ticker);
    }
}
