package com.banking.controller;

import com.banking.model.Card;
import com.banking.model.User;
import com.banking.repository.CardRepository;
import com.banking.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cards")
public class CardController {

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public List<CardDTO> getMyCards() {
        // 1. Get current logged-in user from Security Context (JWT)
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new RuntimeException("User not authenticated");
        }
        String email = auth.getName();

        // 2. Find User entity
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 3. Fetch Cards for this user via Repo
        List<Card> cards = cardRepository.findByAccount_User_Id(user.getId());

        // 4. Map to DTO
        return cards.stream().map(card -> new CardDTO(
                card.getId(),
                card.getCardNumber(),
                user.getFullName(), // Card Holder Name (User's Name)
                card.getExpiryDate().toString(), // Format as needed, simplistic for now
                card.getAccount().getBalance(), // Balance comes from linked account
                card.getSpendingLimit() != null ? card.getSpendingLimit().doubleValue() : 0.0,
                card.getType().toString(),
                card.isFrozen())).collect(Collectors.toList());
    }

    // DTO Record
    public record CardDTO(
            Long id,
            String cardNumber,
            String cardHolder,
            String expiryDate,
            BigDecimal balance,
            double limit,
            String type,
            boolean isFrozen) {
    }
}
