package com.banking.service;

import com.banking.model.Account;
import com.banking.model.Card;
import com.banking.model.CardStatus;
import com.banking.model.CardType;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.CardRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class CardServiceTest {

    @Mock
    private CardRepository cardRepository;

    @Mock
    private AccountRepository accountRepository;

    @InjectMocks
    private CardService cardService;

    private User user;
    private Account account;
    private Long userId = 1L;
    private Long accountId = 1L;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(userId);
        account = new Account();
        account.setId(accountId);
        account.setUser(user);
    }

    @Test
    void createCard_WithNoCards_ShouldSucceed() {
        when(cardRepository.findByAccount_User_Id(userId)).thenReturn(new ArrayList<>());
        when(accountRepository.findById(accountId)).thenReturn(Optional.of(account));
        when(cardRepository.save(any(Card.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Card createdCard = cardService.createCard(userId, accountId, CardType.VISA);

        assertNotNull(createdCard);
        assertEquals(CardStatus.ACTIVE, createdCard.getStatus());
        verify(cardRepository, times(1)).save(any(Card.class));
    }

    @Test
    void createCard_With3ActiveCards_ShouldSucceed() {
        List<Card> cards = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            Card c = new Card();
            c.setStatus(CardStatus.ACTIVE);
            cards.add(c);
        }
        when(cardRepository.findByAccount_User_Id(userId)).thenReturn(cards);
        when(accountRepository.findById(accountId)).thenReturn(Optional.of(account));
        when(cardRepository.save(any(Card.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Card createdCard = cardService.createCard(userId, accountId, CardType.VISA);

        assertNotNull(createdCard);
        verify(cardRepository, times(1)).save(any(Card.class));
    }

    @Test
    void createCard_With4ActiveCards_ShouldFail() {
        List<Card> cards = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Card c = new Card();
            c.setStatus(CardStatus.ACTIVE);
            cards.add(c);
        }
        when(cardRepository.findByAccount_User_Id(userId)).thenReturn(cards);

        RuntimeException exception = assertThrows(RuntimeException.class, () -> {
            cardService.createCard(userId, accountId, CardType.VISA);
        });

        assertEquals("Card limit reached (4/4 active or frozen cards)", exception.getMessage());
        verify(cardRepository, never()).save(any(Card.class));
    }

    @Test
    void createCard_WithMixedStatusCards_ShouldSucceed() {
        // 3 Active, 2 Canceled. Total 5 cards, but only 3 count.
        List<Card> cards = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            Card c = new Card();
            c.setStatus(CardStatus.ACTIVE);
            cards.add(c);
        }
        Card c4 = new Card();
        c4.setStatus(CardStatus.CANCELED);
        cards.add(c4);
        Card c5 = new Card();
        c5.setStatus(CardStatus.CANCELED);
        cards.add(c5);

        when(cardRepository.findByAccount_User_Id(userId)).thenReturn(cards);
        when(accountRepository.findById(accountId)).thenReturn(Optional.of(account));
        when(cardRepository.save(any(Card.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Card createdCard = cardService.createCard(userId, accountId, CardType.VISA);

        assertNotNull(createdCard);
        verify(cardRepository, times(1)).save(any(Card.class));
    }

    @Test
    void createCard_With4FrozenCards_ShouldFail() {
        // Frozen cards count towards limit
        List<Card> cards = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Card c = new Card();
            c.setStatus(CardStatus.FROZEN);
            cards.add(c);
        }
        when(cardRepository.findByAccount_User_Id(userId)).thenReturn(cards);

        assertThrows(RuntimeException.class, () -> {
            cardService.createCard(userId, accountId, CardType.VISA);
        });
    }
}
