package com.banking.service;

import com.banking.model.Account;
import com.banking.model.Card;
import com.banking.model.CardStatus;
import com.banking.model.CardType;
import com.banking.repository.AccountRepository;
import com.banking.repository.CardRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.security.SecureRandom;

/**
 * Card business logic: issuing (with a 4-card limit), freeze/unfreeze,
 * cancellation, spending-limit updates, and monthly-spending calculation.
 */
@Service
public class CardService {

    private static final Logger log = LoggerFactory.getLogger(CardService.class);

    private final CardRepository cardRepository;
    private final AccountRepository accountRepository;
    private final com.banking.repository.TransactionRepository transactionRepository;

    public CardService(CardRepository cardRepository, AccountRepository accountRepository,
            com.banking.repository.TransactionRepository transactionRepository) {
        this.cardRepository = cardRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @SuppressWarnings("null")
    public Card createCard(Long userId, Long accountId, CardType type) {

        // Validate Limit (Max 4 cards with ACTIVE or FROZEN status)
        List<Card> existingCards = cardRepository.findByAccount_User_Id(userId);
        long activeCount = existingCards.stream()
                .filter(c -> c.getStatus() == CardStatus.ACTIVE || c.getStatus() == CardStatus.FROZEN)
                .count();
        if (activeCount >= 4) {
            throw new RuntimeException("Card limit reached (4/4 active or frozen cards)");
        }

        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (!account.getUser().getId().equals(userId)) {
            throw new RuntimeException("Account does not belong to user");
        }

        // BIN prefix determines the card network shown on the generated number.
        String bin;
        switch (type) {
            case MASTERCARD:
                bin = "5326";
                break;
            case AMEX:
                bin = "3782";
                break;
            case DINERS:
                bin = "3614";
                break;
            default:
                bin = "4580"; // VISA
        }
        String cardNumber = generateCardNumber(bin);
        String cvv = String.format("%03d", new SecureRandom().nextInt(1000));
        String pin = String.format("%04d", new SecureRandom().nextInt(10000));

        Card card = Card.builder()
                .cardNumber(cardNumber)
                .cvv(cvv)
                .pin(pin)
                .expiryDate(LocalDate.now().plusYears(4))
                .status(CardStatus.ACTIVE)
                .isFrozen(false)
                .spendingLimit(new BigDecimal("5000.00"))
                .monthlySpending(BigDecimal.ZERO)
                .type(type)
                .account(account)
                .build();

        return cardRepository.save(card);
    }

    // Monthly spending isn't stored — it's computed on the fly from this month's transactions per card.
    @SuppressWarnings("null")
    public List<Card> getUserCards(Long userId) {
        List<Card> cards = cardRepository.findByAccount_User_Id(userId);
        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        for (Card card : cards) {
            BigDecimal spending = transactionRepository.calculateMonthlySpending(
                    card.getAccount().getAccountNumber(), startOfMonth);
            card.setMonthlySpending(spending != null ? spending : BigDecimal.ZERO);
        }
        return cards;
    }

    public void toggleFreeze(Long cardId, Long userId) {
        Card card = cardRepository.findById(cardId)
                .orElseThrow(() -> new RuntimeException("Card not found"));

        if (!card.getAccount().getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }

        if (card.getStatus() == CardStatus.CANCELED) {
            throw new RuntimeException("Cannot freeze a canceled card");
        }

        boolean shouldFreeze = card.getStatus() != CardStatus.FROZEN;
        card.setStatus(shouldFreeze ? CardStatus.FROZEN : CardStatus.ACTIVE);
        card.setFrozen(shouldFreeze);
        cardRepository.save(card);
    }

    public void cancelCard(Long cardId, Long userId) {
        Card card = cardRepository.findById(cardId)
                .orElseThrow(() -> new RuntimeException("Card not found"));

        if (!card.getAccount().getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }

        card.setStatus(CardStatus.CANCELED);
        cardRepository.save(card);
    }

    private String generateCardNumber(String bin) {
        SecureRandom random = new SecureRandom();
        String cardNumber;
        do {
            StringBuilder sb = new StringBuilder(bin);
            for (int i = 0; i < (16 - bin.length()); i++) {
                sb.append(random.nextInt(10));
            }
            cardNumber = sb.toString();
        } while (cardRepository.findByCardNumber(cardNumber).isPresent());
        return cardNumber;
    }

    @org.springframework.transaction.annotation.Transactional
    public void updateCardLimit(Long cardId, BigDecimal newLimit, Long userId) {
        log.debug("CardService: Updating limit for card {} to {}", cardId, newLimit);
        Card card = cardRepository.findById(cardId)
                .orElseThrow(() -> new RuntimeException("Card not found"));

        if (!card.getAccount().getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }

        if (newLimit == null || newLimit.compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("Invalid limit");
        }

        card.setSpendingLimit(newLimit);
        cardRepository.saveAndFlush(card); // Force immediate flush
    }
}
