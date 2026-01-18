package com.banking.service;

import com.banking.model.Account;
import com.banking.model.Card;
import com.banking.model.CardType;
import com.banking.repository.AccountRepository;
import com.banking.repository.CardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class CardService {

    private final CardRepository cardRepository;
    private final AccountRepository accountRepository;

    public Card createCard(Long userId, Long accountId, CardType type) {
        @SuppressWarnings("null")
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (!account.getUser().getId().equals(userId)) {
            throw new RuntimeException("Account does not belong to user");
        }

        String cardNumber = generateCardNumber();
        String cvv = String.format("%03d", new Random().nextInt(1000));

        @SuppressWarnings("null")
        Card card = Card.builder()
                .cardNumber(cardNumber)
                .cvv(cvv)
                .expiryDate(LocalDate.now().plusYears(4))
                .isFrozen(false)
                .spendingLimit(new BigDecimal("5000.00")) // Default limit
                .type(type)
                .account(account)
                .build();

        return cardRepository.save(card);
    }

    @SuppressWarnings("null")
    public List<Card> getUserCards(Long userId) {
        return cardRepository.findByAccount_User_Id(userId);
    }

    public void toggleFreeze(Long cardId, Long userId) {
        @SuppressWarnings("null")
        Card card = cardRepository.findById(cardId)
                .orElseThrow(() -> new RuntimeException("Card not found"));

        if (!card.getAccount().getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }

        card.setFrozen(!card.isFrozen());
        cardRepository.save(card);
    }

    @SuppressWarnings("null")
    private String generateCardNumber() {
        Random random = new Random();
        String cardNumber;
        do {
            StringBuilder sb = new StringBuilder("4"); // Visa start
            for (int i = 0; i < 15; i++) {
                sb.append(random.nextInt(10));
            }
            cardNumber = sb.toString();
        } while (cardRepository.findByCardNumber(cardNumber).isPresent());
        return cardNumber;
    }
}
