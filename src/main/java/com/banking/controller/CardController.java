package com.banking.controller;

import com.banking.dto.CardDTO;
import com.banking.dto.Dtos;
import com.banking.model.Card;
import com.banking.model.CardType;
import com.banking.model.User;
import com.banking.repository.CardRepository;
import com.banking.repository.UserRepository;
import com.banking.service.CardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cards")
@CrossOrigin(origins = { "http://localhost:5173", "http://127.0.0.1:5173" }, allowedHeaders = "*", methods = {
        RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE,
        RequestMethod.OPTIONS })
public class CardController {

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.banking.repository.AccountRepository accountRepository;

    @Autowired
    private CardService cardService;

    @Autowired
    private com.banking.repository.TransactionRepository transactionRepository;

    @GetMapping
    public List<CardDTO> getMyCards() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        List<Card> cards = cardRepository.findByAccount_User_Id(user.getId());

        return cards.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public CardDTO getCardDetails(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Card not found"));

        if (!card.getAccount().getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Unauthorized");
        }

        return convertToDTO(card);
    }

    private CardDTO convertToDTO(Card card) {
        return new CardDTO(
                card.getId(),
                card.getCardNumber(),
                card.getAccount().getUser().getFullName(),
                card.getExpiryDate().toString(),
                card.getAccount().getBalance(),
                card.getMonthlySpending(),
                card.getSpendingLimit().doubleValue(),
                card.getType().toString(),
                card.getStatus().toString(),
                card.getPin(),
                card.getCvv(),
                card.getAccount().getId());
    }

    @PostMapping
    public CardDTO createCard(@RequestBody(required = false) Dtos.CreateCardRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        List<com.banking.model.Account> accounts = accountRepository.findByUser(user);
        com.banking.model.Account mainAccount;

        if (accounts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No account found to link card");
        } else {
            mainAccount = accounts.get(0);
        }

        String selectedType = (request != null && request.getCardType() != null) ? request.getCardType().toUpperCase()
                : "VISA";

        CardType typeEnum;
        try {
            typeEnum = CardType.valueOf(selectedType);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid card type");
        }

        try {
            Card card = cardService.createCard(user.getId(), mainAccount.getId(), typeEnum);
            return convertToDTO(card);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PatchMapping("/{id}/freeze")
    @Transactional
    public ResponseEntity<?> toggleFreeze(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        try {
            cardService.toggleFreeze(id, user.getId());
            Card card = cardRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Card not found after update"));
            return ResponseEntity.ok(card.getStatus());
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PatchMapping("/{id}/limit")
    @Transactional
    public ResponseEntity<?> updateLimit(@PathVariable Long id,
            @RequestBody Dtos.UpdateCardLimitRequest payload) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Card not found"));

        if (!card.getAccount().getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Unauthorized");
        }

        BigDecimal newLimit = payload.getLimit();
        if (newLimit == null || newLimit.compareTo(BigDecimal.ZERO) < 0) {
            return ResponseEntity.badRequest().body("Invalid limit");
        }

        card.setSpendingLimit(newLimit);
        cardRepository.save(card);
        return ResponseEntity.ok(card.getSpendingLimit());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCard(@PathVariable Long id) {
        return cancelCard(id);
    }

    @PatchMapping("/{id}/cancel")
    @Transactional
    public ResponseEntity<?> cancelCard(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        try {
            cardService.cancelCard(id, user.getId());
            return ResponseEntity.ok("Card canceled successfully");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}/transactions")
    public ResponseEntity<?> getCardTransactions(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null)
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");

        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Card not found"));

        if (!card.getAccount().getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Unauthorized");
        }

        String accNum = card.getAccount().getAccountNumber();
        List<com.banking.model.Transaction> transactions = transactionRepository
                .findBySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(accNum, accNum);

        return ResponseEntity.ok(transactions);
    }
}
