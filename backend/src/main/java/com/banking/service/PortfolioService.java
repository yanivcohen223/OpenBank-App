package com.banking.service;

import com.banking.model.Account;
import com.banking.model.Portfolio;
import com.banking.model.Transaction;
import com.banking.repository.AccountRepository;
import com.banking.repository.PortfolioRepository;
import com.banking.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Investment portfolio logic: summary with live prices and P&L, dollar-based
 * buys (quantity derived from price) and share-based sells, with the cash leg
 * recorded against the user's investment account.
 */
@Service
@Transactional
@SuppressWarnings("null")
public class PortfolioService {

    private final PortfolioRepository portfolioRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final StockService stockService;

    public PortfolioService(PortfolioRepository portfolioRepository, AccountRepository accountRepository,
            TransactionRepository transactionRepository, StockService stockService) {
        this.portfolioRepository = portfolioRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.stockService = stockService;
    }

    public Map<String, Object> getPortfolioSummary(Long userId) {
        List<Portfolio> assets = portfolioRepository.findByUserId(userId);
        Account primaryAccount = getInvestmentAccount(userId);

        // Fetch current prices and calculate P&L
        List<Map<String, Object>> enrichedAssets = assets.stream().map(asset -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", asset.getId());
            map.put("symbol", asset.getSymbol());
            map.put("quantity", asset.getQuantity());
            map.put("averagePrice", asset.getAveragePrice());
            map.put("assetType", asset.getAssetType());

            double currentPrice = 0.0;
            try {
                currentPrice = stockService.getPrice(asset.getSymbol());
            } catch (Exception e) {
                // Fallback to average price if API fails, to avoid breaking UI (P&L 0)
                currentPrice = asset.getAveragePrice().doubleValue();
            }

            BigDecimal currentPriceBd = BigDecimal.valueOf(currentPrice);
            BigDecimal currentValue = asset.getQuantity().multiply(currentPriceBd);
            BigDecimal costBasis = asset.getQuantity().multiply(asset.getAveragePrice());

            // P&L Calculation: ((Current - Avg) / Avg) * 100
            double pnlPercent = 0.0;
            if (asset.getAveragePrice().compareTo(BigDecimal.ZERO) > 0) {
                pnlPercent = (currentPrice - asset.getAveragePrice().doubleValue())
                        / asset.getAveragePrice().doubleValue() * 100;
            }

            map.put("currentPrice", currentPriceBd);
            map.put("currentValue", currentValue);
            map.put("pnlPercent", pnlPercent);

            return map;
        }).toList();

        Map<String, Object> summary = new HashMap<>();
        summary.put("assets", enrichedAssets);
        summary.put("buyingPower", primaryAccount.getBalance()); // Renamed from cashBalance

        // Calculate total invested value
        BigDecimal totalInvested = enrichedAssets.stream()
                .map(a -> (BigDecimal) a.get("currentValue"))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Total Portfolio P&L
        BigDecimal totalCostBasis = assets.stream()
                .map(p -> p.getAveragePrice().multiply(p.getQuantity()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        double totalPnlPercent = 0.0;
        if (totalCostBasis.compareTo(BigDecimal.ZERO) > 0) {
            totalPnlPercent = (totalInvested.doubleValue() - totalCostBasis.doubleValue())
                    / totalCostBasis.doubleValue() * 100;
        }

        summary.put("totalInvested", totalInvested);
        summary.put("totalCostBasis", totalCostBasis);
        summary.put("totalPnlPercent", totalPnlPercent);

        return summary;
    }

    @Transactional
    public Portfolio buyAsset(Long userId, String symbol, BigDecimal amount, Portfolio.AssetType type) {
        // 1. Validate Ticker & Get Price
        Double currentPriceVal;
        try {
            currentPriceVal = stockService.getPrice(symbol);
        } catch (Exception e) {
            throw new RuntimeException("Invalid ticker or market data unavailable: " + symbol);
        }
        BigDecimal currentPrice = BigDecimal.valueOf(currentPriceVal);

        // 2. Calculate Quantity
        // Quantity = Amount / Price
        BigDecimal quantity = amount.divide(currentPrice, 4, RoundingMode.HALF_DOWN);

        Account account = getInvestmentAccount(userId);

        // 3. Balance Check
        if (account.getBalance().compareTo(amount) < 0) {
            throw new RuntimeException("Insufficient buying power");
        }

        // 4. Deduct Money
        account.setBalance(account.getBalance().subtract(amount));
        accountRepository.save(account);

        // 5. Record Transaction
        Transaction tx = Transaction.builder()
                .senderAccountNumber(account.getAccountNumber())
                .receiverAccountNumber("INVESTMENT-" + symbol)
                .amount(amount)
                .category("Investment Buy")
                .type(Transaction.TransactionType.WITHDRAWAL)
                .timestamp(LocalDateTime.now())
                .build();
        transactionRepository.save(tx);

        // 6. Update Portfolio
        Portfolio portfolioItem = portfolioRepository.findByUserIdAndSymbol(userId, symbol)
                .orElse(new Portfolio(account.getUser(), symbol, type, BigDecimal.ZERO, BigDecimal.ZERO));

        BigDecimal currentTotalValue = portfolioItem.getQuantity().multiply(portfolioItem.getAveragePrice());
        BigDecimal newTotalValue = currentTotalValue.add(amount);
        BigDecimal newQuantity = portfolioItem.getQuantity().add(quantity);
        BigDecimal newAveragePrice = newTotalValue.divide(newQuantity, 2, RoundingMode.HALF_UP);

        portfolioItem.setQuantity(newQuantity);
        portfolioItem.setAveragePrice(newAveragePrice);

        return portfolioRepository.save(portfolioItem);
    }

    @Transactional
    public void sellAsset(Long userId, String symbol, BigDecimal quantity) {
        // 1. Get Real-Time Price
        Double currentPriceVal;
        try {
            currentPriceVal = stockService.getPrice(symbol);
        } catch (Exception e) {
            throw new RuntimeException("Market data unavailable for sale: " + symbol);
        }
        BigDecimal currentPrice = BigDecimal.valueOf(currentPriceVal);

        Portfolio portfolioItem = portfolioRepository.findByUserIdAndSymbol(userId, symbol)
                .orElseThrow(() -> new RuntimeException("Asset not found in portfolio"));

        if (portfolioItem.getQuantity().compareTo(quantity) < 0) {
            throw new RuntimeException("Insufficient asset quantity");
        }

        Account account = getInvestmentAccount(userId);
        BigDecimal totalSaleValue = currentPrice.multiply(quantity);

        // 2. Add Money
        account.setBalance(account.getBalance().add(totalSaleValue));
        accountRepository.save(account);

        // 3. Record Transaction
        Transaction tx = Transaction.builder()
                .senderAccountNumber("INVESTMENT-" + symbol)
                .receiverAccountNumber(account.getAccountNumber())
                .amount(totalSaleValue)
                .category("Investment Return")
                .type(Transaction.TransactionType.DEPOSIT)
                .timestamp(LocalDateTime.now())
                .build();
        transactionRepository.save(tx);

        // 4. Update Portfolio
        BigDecimal newQuantity = portfolioItem.getQuantity().subtract(quantity);
        if (newQuantity.compareTo(BigDecimal.ZERO) <= 0) { // Safety check for <= 0
            portfolioRepository.delete(portfolioItem);
        } else {
            portfolioItem.setQuantity(newQuantity);
            portfolioRepository.save(portfolioItem);
        }
    }

    // Cash settles against the INVESTMENT account, falling back to CHECKING if the user has none.
    private Account getInvestmentAccount(Long userId) {
        return accountRepository.findByUserId(userId).stream()
                .filter(a -> "INVESTMENT".equals(a.getType().name()))
                .findFirst()
                .or(() -> accountRepository.findByUserId(userId).stream()
                        .filter(a -> "CHECKING".equals(a.getType().name()))
                        .findFirst())
                .orElseThrow(() -> new RuntimeException("No investment or checking account found"));
    }
}
