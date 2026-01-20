package com.banking.service;

import dev.langchain4j.agent.tool.Tool;
import org.springframework.stereotype.Component;
import com.banking.repository.AccountRepository;
import com.banking.model.Account;
import java.util.List;

@Component
public class InvestmentTools {

    private final StockService stockService;
    private final AccountRepository accountRepository;

    public InvestmentTools(StockService stockService, AccountRepository accountRepository) {
        this.stockService = stockService;
        this.accountRepository = accountRepository;
    }

    @Tool("Fetches real-time market data for major indices and stocks like SPY, QQQ, AAPL")
    public String getMarketData() {
        System.out.println("AI Agent calling tool: getMarketData()");
        return stockService.getTopMarketTrends();
    }

    @Tool("Fetches the current price of a specific stock ticker (e.g., AAPL, TSLA)")
    public String getStockPrice(String ticker) {
        System.out.println("AI Agent calling tool: getStockPrice(" + ticker + ")");
        return stockService.getStockPrice(ticker);
    }

    @Tool("Fetches the account balance for a specific user ID")
    public String getUserBalance(Long userId) {
        List<Account> accounts = accountRepository.findByUserId(userId);
        if (accounts.isEmpty()) {
            return "User has no accounts.";
        }
        // Assuming primary account or summing them up. For simplicity, just listing
        // them.
        StringBuilder sb = new StringBuilder();
        for (Account acc : accounts) {
            sb.append(acc.getType()).append(": $").append(acc.getBalance()).append("; ");
        }
        return sb.toString();
    }
}
